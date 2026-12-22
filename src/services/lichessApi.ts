import { AppLanguage, FetchFilterOptions } from '../types/chess';
import {
  parseLichessNdjsonObject,
  RawLichessGameInput,
} from '../utils/gameParser';
import { matchesRatedFilter } from '../utils/ratedFilter';

export interface LichessFetchResult {
  success: boolean;
  games: RawLichessGameInput[];
  requestUrl?: string;
  errorReasonAr?: string;
}

/**
 * Finds the timestamp (ms) of the newest saved game in IndexedDB.
 * Prefers games matching `targetUsername` (case-insensitive) if present,
 * otherwise falls back to the newest game in the database.
 */
export function getLatestGameTimestamp(
  savedGames: Array<{ createdAt: number; username?: string }>,
  targetUsername?: string
): number | null {
  if (!Array.isArray(savedGames) || savedGames.length === 0) {
    return null;
  }

  const normalizedUser = (targetUsername || '').trim().toLowerCase();
  const userMatches = normalizedUser
    ? savedGames.filter(
        (g) => (g.username || '').trim().toLowerCase() === normalizedUser
      )
    : [];

  const pool = userMatches.length > 0 ? userMatches : savedGames;
  let maxTs = -Infinity;
  for (const g of pool) {
    if (typeof g.createdAt === 'number' && Number.isFinite(g.createdAt)) {
      if (g.createdAt > maxTs) {
        maxTs = g.createdAt;
      }
    }
  }
  return maxTs > 0 ? maxTs : null;
}

/**
 * Formats a game timestamp (ms) into YYYY/MM/DD HH:MM:SS for display.
 */
export function formatGameTimestampAr(
  timestampMs: number | null | undefined,
  language: AppLanguage = 'ar'
): string {
  if (!timestampMs || !Number.isFinite(timestampMs)) {
    return language === 'ar' ? 'غير متاح بعد' : 'Not available yet';
  }
  const d = new Date(timestampMs);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${yyyy}/${mm}/${dd} ${hh}:${min}:${ss}`;
}

/**
 * Builds the exact Lichess API URL with `sort=dateDesc`, `since={lastGameTimestamp + 1}` when syncing,
 * and `clocks=true&opening=true&evals=true&accuracy=true&pgnInJson=true`.
 */
export function buildLichessGamesApiUrl(options: FetchFilterOptions): string {
  const cleanUser = options.username.trim();
  const params = new URLSearchParams({
    sort: 'dateDesc',
    clocks: 'true',
    opening: 'true',
    evals: 'true',
    accuracy: 'true',
    pgnInJson: 'true',
  });

  // maxGames === 0 means Full Archive (unlimited — omit `max` so Lichess streams the entire archive)
  if (Number.isFinite(options.maxGames) && options.maxGames > 0) {
    params.set('max', String(Math.floor(options.maxGames)));
  }

  if (options.speeds.length > 0 && options.speeds.length < 4) {
    params.set('perfType', options.speeds.join(','));
  }

  if (options.color !== 'all') {
    params.set('color', options.color);
  }

  if (options.ratedFilter === 'rated') {
    params.set('rated', 'true');
  } else if (options.ratedFilter === 'unrated') {
    params.set('rated', 'false');
  }

  if (
    typeof options.sinceTimestampMs === 'number' &&
    Number.isFinite(options.sinceTimestampMs) &&
    options.sinceTimestampMs > 0
  ) {
    params.set('since', String(Math.floor(options.sinceTimestampMs)));
  } else if (!options.isSyncLatest && options.periodDays !== 'all') {
    const sinceMs = Date.now() - options.periodDays * 24 * 60 * 60 * 1000;
    params.set('since', String(sinceMs));
  }

  return `https://lichess.org/api/games/user/${encodeURIComponent(
    cleanUser
  )}?${params.toString()}`;
}

/**
 * Fetches public games for a Lichess username using the official public endpoint:
 * GET https://lichess.org/api/games/user/{user}?sort=dateDesc&clocks=true&opening=true&evals=true&accuracy=true&pgnInJson=true
 * with Accept: application/x-ndjson and cache: 'no-store'.
 * Respects rate limits: 1 request at a time, and on HTTP 429 waits 60 seconds before retrying automatically.
 */
export async function fetchLichessUserGames(
  options: FetchFilterOptions,
  onStatusUpdate?: (msg: string) => void,
  language: AppLanguage = 'ar'
): Promise<LichessFetchResult> {
  const isAr = language === 'ar';
  const cleanUser = options.username.trim();
  if (!cleanUser) {
    return {
      success: false,
      games: [],
      errorReasonAr: isAr
        ? 'يرجى إدخال اسم المستخدم على منصة Lichess أولاً.'
        : 'Please enter a Lichess username first.',
    };
  }

  const url = buildLichessGamesApiUrl(options);

  const executeRequest = async (isRetryAfter429: boolean): Promise<LichessFetchResult> => {
    try {
      onStatusUpdate?.(
        isRetryAfter429
          ? isAr
            ? 'جاري استئناف جلب المباريات من Lichess بعد انتهاء مهلة الانتظار...'
            : 'Resuming Lichess games fetch after rate-limit cooldown...'
          : options.isSyncLatest
          ? isAr
            ? `جاري فحص وجلب أحدث المباريات للمستخدم ${cleanUser} من Lichess بدون كاش...`
            : `Checking and fetching latest Lichess games for "${cleanUser}"...`
          : isAr
          ? `جاري الاتصال بواجهة Lichess المفتوحة لجلب أحدث مباريات ${cleanUser}...`
          : `Connecting to Lichess API to fetch games for "${cleanUser}"...`
      );

      const response = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          Accept: 'application/x-ndjson',
        },
      });

      if (response.status === 429) {
        if (isRetryAfter429) {
          return {
            success: false,
            games: [],
            requestUrl: url,
            errorReasonAr: isAr
              ? 'استمر تقييد المعدل (HTTP 429) من خادم Lichess بعد الانتظار 60 ثانية. يمكنك رفع ملف PGN يدوياً مباشرةً.'
              : 'Lichess rate limit (HTTP 429) persisted after waiting 60 seconds. You can upload a PGN file manually instead.',
          };
        }
        // Wait 60 seconds as required by Lichess API rate limit policy
        for (let sec = 60; sec > 0; sec--) {
          onStatusUpdate?.(
            isAr
              ? `تم الوصول إلى حد الطلبات المؤقت على Lichess (رمز 429). ننتظر ${sec} ثانية قبل الاستكمال التلقائي...`
              : `Lichess temporary rate limit reached (HTTP 429). Waiting ${sec}s before retrying automatically...`
          );
          await new Promise((r) => setTimeout(r, 1000));
        }
        return executeRequest(true);
      }

      if (response.status === 404) {
        return {
          success: false,
          games: [],
          requestUrl: url,
          errorReasonAr: isAr
            ? `لم يتم العثور على المستخدم "${cleanUser}" على منصة Lichess (رمز الخطأ 404). تأكد من كتابة الاسم بشكل صحيح أو ارفع ملف PGN يدوياً.`
            : `User "${cleanUser}" was not found on Lichess (HTTP 404). Check the spelling or upload a PGN file manually.`,
        };
      }

      if (!response.ok) {
        return {
          success: false,
          games: [],
          requestUrl: url,
          errorReasonAr: isAr
            ? `فشل الطلب من خادم Lichess (رمز الحالة HTTP ${response.status}). يمكنك استخدام بديل رفع ملف PGN يدوياً.`
            : `Request to Lichess failed (HTTP ${response.status}). You can upload a PGN file manually instead.`,
        };
      }

      const text = await response.text();
      const lines = text
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);

      const gamesMap = new Map<string, RawLichessGameInput>();
      for (const line of lines) {
        try {
          const obj = JSON.parse(line);
          const parsed = parseLichessNdjsonObject(obj, cleanUser);
          if (
            parsed &&
            (options.speeds.length === 0 ||
              options.speeds.includes(parsed.speed)) &&
            matchesRatedFilter(parsed.rated, options.ratedFilter) &&
            !gamesMap.has(parsed.gameId)
          ) {
            gamesMap.set(parsed.gameId, parsed);
          }
        } catch {
          // ignore malformed line
        }
      }

      // Always sort newest to oldest
      const games = Array.from(gamesMap.values()).sort(
        (a, b) => b.createdAt - a.createdAt
      );

      if (games.length === 0) {
        if (options.isSyncLatest) {
          return {
            success: true,
            games: [],
            requestUrl: url,
          };
        }
        return {
          success: false,
          games: [],
          requestUrl: url,
          errorReasonAr: isAr
            ? `لم يتم العثور على مباريات عامة تطابق الفلاتر المحددة للمستخدم "${cleanUser}". جرّب توسيع الفلاتر أو ارفع ملف PGN يدوياً.`
            : `No public games matching your filters were found for "${cleanUser}". Try broadening the filters or upload a PGN file manually.`,
        };
      }

      return {
        success: true,
        games,
        requestUrl: url,
      };
    } catch (err: any) {
      return {
        success: false,
        games: [],
        requestUrl: url,
        errorReasonAr: isAr
          ? `تعذر الاتصال المباشر بخادم Lichess بسبب الشبكة أو قيود المتصفح (CORS / Network Error: ${
              err?.message || 'غير معروف'
            }). استخدم زر "رفع ملف PGN يدوياً" أدناه لتحليل مبارياتك محلياً بالكامل.`
          : `Could not reach Lichess due to network or browser restrictions (${
              err?.message || 'Unknown error'
            }). Use "Upload PGN manually" below to analyze your games locally.`,
      };
    }
  };

  return executeRequest(false);
}
