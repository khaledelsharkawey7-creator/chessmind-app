export interface BilingualText {
  ar: string;
  en: string;
}

export type OpeningMoveStyle =
  | 'aggressive'
  | 'balanced'
  | 'solid'
  | 'positional'
  | 'tactical'
  | 'flexible';

export type OpeningLineKind = 'main' | 'trap_punishment' | 'personal';

export type CourseEngineMode = 'fast' | 'precise';

export type LichessExplorerBracketId =
  | '1400-1600'
  | '1600-1800'
  | '1800-2000'
  | '2000+'
  | 'masters';

export interface PersonalOpeningPositionInsight {
  /** Number of times the user reached this position in their imported games */
  positionReachedCount: number;
  /** Number of times the opponent played the incoming move against the user */
  opponentMoveFacedCount: number;
  opponentMoveSan?: string;
  /** User's most-played reply in imported games at this position */
  userMostPlayedSan: string;
  userMostPlayedUci: string;
  /** Number of times the user played `userMostPlayedSan` in this position */
  userMostPlayedCount: number;
  /** Soundness compared to Stockfish best move: <=40cp sound, >=80cp mistake, else playable */
  soundness: 'sound' | 'playable' | 'mistake';
  /** Centipawn gap relative to Stockfish best move */
  cpDiffFromBest: number;
  bestEngineReplySan?: string;
  bestEngineReplyUci?: string;
  /** Coach explanation when user's personal move is a mistake (>=0.8 pawns worse) */
  mistakeExplanation?: BilingualText;
  /** True when user's sound move is presented alongside another strong option as an interactive choice */
  hasAlternativeStrongOption?: boolean;
  winRatePct?: number;
}

export interface OpeningLineMeta {
  lineId: string;
  title: BilingualText;
  whiteSystemLabel: BilingualText;
  blackStyle: OpeningMoveStyle;
  summary: BilingualText;
  lineKind?: OpeningLineKind;
  trapWarning?: BilingualText;
  opponentMoveFrequencyPct?: number;
  personalFacedCount?: number;
}

export interface OpeningMoveNode {
  id: string;
  /** UCI move string, e.g. 'e2e4', 'c7c5', 'e8g8' */
  uci: string;
  /** Standard Algebraic Notation, e.g. 'e4', 'c5', 'O-O' */
  san: string;
  /** Move style classification */
  style: OpeningMoveStyle;
  /** Short 1-sentence explanation of the move's purpose */
  explanation: BilingualText;
  /** Very concise GM-style description shown on Branching Point option cards (when user has 2+ choices) */
  branchChoiceSummary?: BilingualText;
  /** Spoiler-free conceptual hint for Quiz Mode (MUST NOT name destination square or SAN!) */
  quizHint?: BilingualText;
  /** Optional personalized insight from user's own imported games at this position */
  personalInsight?: PersonalOpeningPositionInsight;
  /** Marks a user branch option derived from the user's own sound personal repertoire */
  isPersonalChoiceOption?: boolean;
  /** Marks a node that punishes a common opponent trap or mistake */
  isTrapPunishment?: boolean;
  /** Attached to leaf nodes to register a named trainable/quizzable line */
  lineMeta?: OpeningLineMeta;
  children?: OpeningMoveNode[];
}

export interface AdoptedCourseMeta {
  engineMode: CourseEngineMode;
  explorerBracket: LichessExplorerBracketId;
  usedOfflineFallback: boolean;
  personalGamesMatchedCount: number;
  trapLinesCount: number;
  trunkMovesSan: string[];
  createdAt: number;
  /** Tracks Opening Coach Narrative Engine version so older saved cards auto-upgrade offline */
  narrativeVersion?: number;
}

export interface OpeningCourse {
  id: string;
  eco: string;
  title: BilingualText;
  subtitle: BilingualText;
  userColor: 'white' | 'black';
  /** Strictly 2 concise lines: short welcome + core idea/advantages */
  coachWelcome: {
    greeting: BilingualText;
    coreIdea: BilingualText;
  };
  roots: OpeningMoveNode[];
  /** Present on user-adopted custom opening courses (single active "In Progress" card) */
  isAdoptedCustom?: boolean;
  status?: 'in_progress' | 'built_in';
  canonicalOpeningId?: string;
  adoptedMeta?: AdoptedCourseMeta;
}

export type OpeningFirstMoveGroup = 'e4' | 'd4' | 'flank';
export type OpeningSide = 'white' | 'black';
export type OpeningColorFilter = 'all' | 'white' | 'black';

export interface OpeningGroupCopy {
  moveLabel: BilingualText;
  title: BilingualText;
  description: BilingualText;
}

export interface OpeningFirstMoveGroupMeta {
  id: OpeningFirstMoveGroup;
  white: OpeningGroupCopy;
  black: OpeningGroupCopy;
}

export interface OpeningFamily {
  id: string;
  firstMoveGroup: OpeningFirstMoveGroup;
  ecoRange: string;
  title: BilingualText;
  startingMoves: string;
  coreIdea: BilingualText;
  primaryColor: 'white' | 'black';
  variationIds: readonly string[];
}

