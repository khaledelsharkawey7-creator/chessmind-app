import { RatedFilterMode } from '../types/chess';

/**
 * Infers whether a game is rated from parsed PGN headers.
 * Returns explicit `true`/`false` when reliably known, otherwise `undefined`.
 */
export function inferRatedFromPgnHeaders(
  headers: Record<string, string>
): boolean | undefined {
  if (!headers || typeof headers !== 'object') {
    return undefined;
  }

  const rawRated = headers.Rated?.trim().toLowerCase();
  if (rawRated === 'true' || rawRated === 'yes' || rawRated === '1') {
    return true;
  }
  if (rawRated === 'false' || rawRated === 'no' || rawRated === '0') {
    return false;
  }

  const event = headers.Event?.trim() || '';
  if (event) {
    if (/\b(casual|unrated|friendly)\b/i.test(event)) {
      return false;
    }
    if (/\brated\b/i.test(event)) {
      return true;
    }
  }

  const whiteDiff = headers.WhiteRatingDiff?.trim();
  const blackDiff = headers.BlackRatingDiff?.trim();
  if (
    (whiteDiff && whiteDiff.length > 0) ||
    (blackDiff && blackDiff.length > 0)
  ) {
    return true;
  }

  return undefined;
}

/**
 * Extracts `[Key "Value"]` headers from a raw PGN string and infers rated status.
 */
export function inferRatedFromPgn(pgn: string): boolean | undefined {
  if (typeof pgn !== 'string' || !pgn.trim()) {
    return undefined;
  }

  const headers: Record<string, string> = {};
  const headerRegex = /^\[([A-Za-z0-9_]+)\s+"([^"]*)"\]/gm;
  let match: RegExpExecArray | null;
  while ((match = headerRegex.exec(pgn)) !== null) {
    headers[match[1]] = match[2];
  }

  return inferRatedFromPgnHeaders(headers);
}

/**
 * Checks whether a game's `rated` flag matches the selected `RatedFilterMode`.
 * Legacy cached games where `rated` is `undefined` remain visible in `'all'` mode.
 */
export function matchesRatedFilter(
  rated: boolean | undefined,
  filter?: RatedFilterMode
): boolean {
  if (!filter || filter === 'all') {
    return true;
  }
  if (filter === 'rated') {
    return rated === true;
  }
  if (filter === 'unrated') {
    return rated === false;
  }
  return true;
}
