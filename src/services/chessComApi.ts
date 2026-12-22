import { AppLanguage, FetchFilterOptions, TimeClass } from '../types/chess';
import { formatGamesCount } from '../utils/i18nHelpers';
import { RawLichessGameInput, RawPlyEvaluation } from '../utils/gameParser';
import { inferRatedFromPgn, matchesRatedFilter } from '../utils/ratedFilter';

export interface ChessComFetchResult {
  rawGames: RawLichessGameInput[];
  normalizedUsername: string;
}

/**
 * Pure, unit-testable function that filters Chess.com monthly archive URLs (`/YYYY/MM`)
 * by the selected time period (`periodDays`) BEFORE downloading them, and returns them
 * ordered from newest month to oldest month so we stop downloading as soon as `maxGames` is reached.
 */
export function filterChessComArchiveUrlsByPeriod(
  archiveUrls: string[],
  periodDays: number,
  nowMs: number = Date.now()
): string[] {
  if (!Array.isArray(archiveUrls) || archiveUrls.length === 0) {
    return [];
  }

  // If periodDays <= 0, include all months sorted newest-first
  if (!Number.isFinite(periodDays) || periodDays <= 0) {
    return [...archiveUrls].reverse();
  }

  const cutoffMs = nowMs - periodDays * 24 * 60 * 60 * 1000;
  const cutoffDate = new Date(cutoffMs);
  const cutoffYear = cutoffDate.getUTCFullYear();
  const cutoffMonth = cutoffDate.getUTCMonth() + 1; // 1..12

  const matched: Array<{ url: string; year: number; month: number }> = [];

  for (const url of archiveUrls) {
    const m = url.match(/\/(\d{4})\/(\d{1,2})\/?$/);
    if (!m) continue;
    const year = parseInt(m[1], 10);
    const month = parseInt(m[2], 10);
    if (!Number.isFinite(year) || !Number.isFinite(month)) continue;

    // A monthly archive `/YYYY/MM` can contain games after cutoffDate if (year, month) >= (cutoffYear, cutoffMonth)
    if (
      year > cutoffYear ||
      (year === cutoffYear && month >= cutoffMonth)
    ) {
      matched.push({ url, year, month });
    }
  }

  // Sort from newest month to oldest month
  matched.sort((a, b) =>
    b.year !== a.year ? b.year - a.year : b.month - a.month
  );

  return matched.map((item) => item.url);
}

/**
 * Adapts a single Chess.com public API game object into our unified `RawLichessGameInput` format
 * with `platform: 'chess.com'` and normalized `timeClass` (`rapid` | `blitz` | `bullet` | `classical`).
 */
export function adaptChessComGameObject(
  obj: any,
  targetUsername: string
): RawLichessGameInput | null {
  if (!obj || typeof obj.pgn !== 'string' || !obj.pgn.trim()) {
    return null;
  }
  if (obj.rules && obj.rules !== 'chess') {
    return null;
  }

  const rawTimeClass = String(obj.time_class || 'rapid').toLowerCase();
  const timeClass: TimeClass =
    rawTimeClass === 'bullet'
      ? 'bullet'
      : rawTimeClass === 'blitz'
      ? 'blitz'
      : rawTimeClass === 'rapid'
      ? 'rapid'
      : 'classical'; // maps 'daily' / classical to 'classical'

  const whiteName = String(obj.white?.username || 'White');
  const blackName = String(obj.black?.username || 'Black');
  const whiteRating = Number(obj.white?.rating) || 1500;
  const blackRating = Number(obj.black?.rating) || 1500;

  const whiteRes = String(obj.white?.result || '').toLowerCase();
  const blackRes = String(obj.black?.result || '').toLowerCase();
  let winner: 'white' | 'black' | undefined = undefined;
  if (whiteRes === 'win') winner = 'white';
  else if (blackRes === 'win') winner = 'black';

  const status =
    winner === 'white'
      ? blackRes || 'normal'
      : winner === 'black'
      ? whiteRes || 'normal'
      : whiteRes || 'draw';

  // Parse time_control e.g. "600" or "180+2" or "1/86400"
  const tcStr = String(obj.time_control || '600');
  let initialClockSeconds = 600;
  let incrementSeconds = 0;
  if (tcStr.includes('/')) {
    const parts = tcStr.split('/');
    initialClockSeconds = Number(parts[1]) || 86400;
  } else {
    const [initPart, incPart] = tcStr.split('+');
    initialClockSeconds = Number(initPart) || 600;
    incrementSeconds = Number(incPart) || 0;
  }

  const endTimeSec = Number(obj.end_time);
  const createdAt =
    Number.isFinite(endTimeSec) && endTimeSec > 0
      ? endTimeSec * 1000
      : Date.now();

  const pgn = obj.pgn.replace(/\}\s*\{/g, ' ');

  // Extract ECO and Opening name from PGN headers or ECOUrl
  const ecoMatch = pgn.match(/^\[ECO\s+"([^"]+)"\]/m);
  const openingMatch = pgn.match(/^\[Opening\s+"([^"]+)"\]/m);
  const ecoUrlMatch = pgn.match(/^\[ECOUrl\s+"([^"]+)"\]/m);

  const eco = ecoMatch?.[1] || 'B00';
  let openingName = openingMatch?.[1] || '';
  if (!openingName && ecoUrlMatch?.[1]) {
    const slug = ecoUrlMatch[1].split('/').pop() || '';
    openingName = decodeURIComponent(slug).replace(/-/g, ' ').trim();
  }
  if (!openingName) {
    openingName = 'Chess.com Opening';
  }

  // Extract [%clk ...] and optional [%eval ...] from PGN comments
  const commentRegex = /\{([^}]*)\}/g;
  const extractedClocksCs: number[] = [];
  const extractedEvals: RawPlyEvaluation[] = [];
  let hasAnyEval = false;
  let cMatch: RegExpExecArray | null;
  while ((cMatch = commentRegex.exec(pgn)) !== null) {
    const comment = cMatch[1];
    const clkM = comment.match(/\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/);
    const evalM = comment.match(/\[%eval\s+(#?[+-]?[0-9.]+)\]/);
    if (!clkM && !evalM) continue;

    if (clkM) {
      const hrs = parseInt(clkM[1], 10) || 0;
      const mins = parseInt(clkM[2], 10) || 0;
      const secs = parseFloat(clkM[3]) || 0;
      extractedClocksCs.push(Math.round((hrs * 3600 + mins * 60 + secs) * 100));
    }

    if (evalM) {
      hasAnyEval = true;
      const val = evalM[1];
      if (val.startsWith('#')) {
        extractedEvals.push({ mate: parseInt(val.slice(1), 10) || 1 });
      } else {
        extractedEvals.push({ cp: Math.round(parseFloat(val) * 100) });
      }
    } else if (hasAnyEval) {
      extractedEvals.push({});
    }
  }

  // Extract unique ID from URL e.g. https://www.chess.com/game/live/123456789
  const urlStr = String(obj.url || obj.uuid || '');
  const idMatch = urlStr.match(/\/(\d+)\/?$/);
  const rawId = idMatch?.[1] || obj.uuid || `${createdAt}_${whiteName}_${blackName}`;
  const gameId = `chesscom_${rawId}`;

  const rated: boolean =
    typeof obj.rated === 'boolean'
      ? obj.rated
      : inferRatedFromPgn(pgn) ?? true;

  return {
    gameId,
    platform: 'chess.com',
    timeClass,
    username: targetUsername,
    whiteName,
    blackName,
    whiteRating,
    blackRating,
    winner,
    status,
    speed: timeClass,
    rated,
    createdAt,
    eco,
    openingName,
    initialClockSeconds,
    incrementSeconds,
    pgn,
    clocksCentiseconds: extractedClocksCs.length > 0 ? extractedClocksCs : undefined,
    lichessPlyEvals: hasAnyEval ? extractedEvals : undefined,
    lichessWhiteAccuracy:
      typeof obj.accuracies?.white === 'number' ? obj.accuracies.white : undefined,
    lichessBlackAccuracy:
      typeof obj.accuracies?.black === 'number' ? obj.accuracies.black : undefined,
  };
}

/**
 * Fetches games for a Chess.com username from the official public API:
 * 1. Fetches `https://api.chess.com/pub/player/{username}/games/archives`
 * 2. Filters archive URLs (`/YYYY/MM`) by `periodDays` BEFORE downloading them
 * 3. Downloads matching monthly archives newest-first until `maxGames` is satisfied
 */
export async function fetchChessComUserGames(
  options: FetchFilterOptions & { sinceTimestampMs?: number },
  onStatusUpdate?: (msg: string) => void,
  language: AppLanguage = 'ar'
): Promise<ChessComFetchResult> {
  const isAr = language === 'ar';
  const cleanUser = (options.chessComUsername || options.username || '')
    .trim()
    .toLowerCase();
  if (!cleanUser) {
    throw new Error(
      isAr
        ? 'يرجى إدخال اسم مستخدم Chess.com صحيح.'
        : 'Please enter a valid Chess.com username.'
    );
  }

  onStatusUpdate?.(
    isAr
      ? `جاري الاتصال بـ Chess.com لجلب أرشيف اللاعب "${cleanUser}"...`
      : `Connecting to Chess.com to fetch archives for "${cleanUser}"...`
  );

  const archivesUrl = `https://api.chess.com/pub/player/${encodeURIComponent(
    cleanUser
  )}/games/archives`;

  const archivesResp = await fetch(archivesUrl, { cache: 'no-store' });
  if (archivesResp.status === 404) {
    throw new Error(
      isAr
        ? `لم يتم العثور على اللاعب "${cleanUser}" على منصة Chess.com.`
        : `Player "${cleanUser}" was not found on Chess.com.`
    );
  }
  if (!archivesResp.ok) {
    throw new Error(
      isAr
        ? `فشل جلب أرشيف Chess.com (رمز الحالة: ${archivesResp.status}).`
        : `Failed to fetch Chess.com archives (HTTP ${archivesResp.status}).`
    );
  }

  const archivesJson = await archivesResp.json();
  const allArchiveUrls: string[] = Array.isArray(archivesJson?.archives)
    ? archivesJson.archives
    : [];

  if (allArchiveUrls.length === 0) {
    return { rawGames: [], normalizedUsername: cleanUser };
  }

  const numericPeriodDays =
    typeof options.periodDays === 'number' ? options.periodDays : 0;

  const filteredArchiveUrls = filterChessComArchiveUrlsByPeriod(
    allArchiveUrls,
    numericPeriodDays,
    Date.now()
  );

  const cutoffMs =
    options.sinceTimestampMs && options.sinceTimestampMs > 0
      ? options.sinceTimestampMs
      : numericPeriodDays > 0
      ? Date.now() - numericPeriodDays * 24 * 60 * 60 * 1000
      : 0;

  const allowedSpeeds = new Set<TimeClass>(
    options.speeds && options.speeds.length > 0
      ? options.speeds
      : ['rapid', 'blitz', 'bullet', 'classical']
  );

  const isUnlimited = !Number.isFinite(options.maxGames) || options.maxGames <= 0;
  const maxGames = isUnlimited ? Number.POSITIVE_INFINITY : Math.floor(options.maxGames);
  const collected: RawLichessGameInput[] = [];

  for (let i = 0; i < filteredArchiveUrls.length; i++) {
    if (collected.length >= maxGames) break;
    const monthUrl = filteredArchiveUrls[i];
    const monthLabel = monthUrl.split('/').slice(-2).join('/');
    onStatusUpdate?.(
      isUnlimited
        ? isAr
          ? `جاري تحميل مباريات Chess.com لشهر ${monthLabel} (${formatGamesCount(collected.length, 'ar')} — الأرشيف الكامل)...`
          : `Loading Chess.com games for ${monthLabel} (${formatGamesCount(collected.length, 'en')} — full archive)...`
        : isAr
        ? `جاري تحميل مباريات Chess.com لشهر ${monthLabel} (${collected.length}/${maxGames})...`
        : `Loading Chess.com games for ${monthLabel} (${collected.length}/${maxGames})...`
    );

    const monthResp = await fetch(monthUrl, { cache: 'no-store' });
    if (!monthResp.ok) continue;

    const monthData = await monthResp.json();
    const gamesArr: any[] = Array.isArray(monthData?.games)
      ? monthData.games
      : [];

    // Process from newest to oldest within the month
    for (let gIdx = gamesArr.length - 1; gIdx >= 0; gIdx--) {
      if (collected.length >= maxGames) break;
      const gObj = gamesArr[gIdx];
      const adapted = adaptChessComGameObject(gObj, cleanUser);
      if (!adapted) continue;

      if (cutoffMs > 0 && adapted.createdAt < cutoffMs) {
        continue;
      }
      if (
        adapted.timeClass &&
        !allowedSpeeds.has(adapted.timeClass)
      ) {
        continue;
      }
      if (!matchesRatedFilter(adapted.rated, options.ratedFilter)) {
        continue;
      }

      collected.push(adapted);
    }
  }

  collected.sort((a, b) => b.createdAt - a.createdAt);

  return {
    rawGames: isUnlimited ? collected : collected.slice(0, maxGames),
    normalizedUsername: cleanUser,
  };
}
