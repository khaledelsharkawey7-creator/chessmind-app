export type GameSpeed = 'bullet' | 'blitz' | 'rapid' | 'classical';
export type TimeClass = GameSpeed;
export type ChessPlatform = 'lichess' | 'chess.com';
export type GlobalPlatformScope = 'all' | 'lichess' | 'chess.com';
export type RatedFilterMode = 'all' | 'rated' | 'unrated';
export type AppLanguage = 'ar' | 'en';
export type PlayerColor = 'white' | 'black';
export type GameResult = 'win' | 'draw' | 'loss';
export type EvalSource = 'Lichess' | 'Chess.com' | 'Stockfish WASM' | 'Fallback Engine';

export type MoveClassification =
  | 'Book'
  | 'Forced'
  | 'Great'
  | 'Best'
  | 'Excellent'
  | 'Good'
  | 'Inaccuracy'
  | 'Mistake'
  | 'Blunder';

export type GamePhase = 'opening' | 'middlegame' | 'endgame';

export type MistakeCategory =
  | 'missed_tactic'
  | 'blundered_tactic'
  | 'positional_error'
  | 'bad_simplification'
  | 'wasted_winning_pos';

export type TacticalSubTheme =
  | 'hanging_piece'
  | 'fork'
  | 'pin_skewer'
  | 'mate_threat'
  | 'pawn_structure'
  | 'piece_activity'
  | 'king_safety'
  | 'bad_trade'
  | 'endgame_technique'
  | 'none';

export type PositionContextState = 'equal' | 'winning' | 'losing';

export type MoveKind = 'capture' | 'check' | 'promotion' | 'castling' | 'quiet';

export interface MistakeAnnotation {
  category: MistakeCategory;
  categoryLabelAr: string;
  categoryLabelEn?: string;
  subTheme: TacticalSubTheme;
  subThemeLabelAr: string;
  subThemeLabelEn?: string;
  positionStateBefore: PositionContextState;
  positionStateLabelAr: string;
  positionStateLabelEn?: string;
  isTimeTrouble: boolean;
  isFastError: boolean;
  timeRemainingSec: number | null;
  timeSpentSec: number | null;
  pieceInvolved: string;
  pieceLabelAr: string;
  pieceLabelEn?: string;
  moveKind: MoveKind;
  moveKindLabelAr: string;
  moveKindLabelEn?: string;
  explanationAr: string;
  explanationEn?: string;
  isHeuristic: boolean;
}

export interface AnalyzedMove {
  ply: number;
  moveNumber: number;
  color: PlayerColor;
  isUserMove: boolean;
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  /** Centipawns from the perspective of the tracked user (flipped if user is black). Mate converted to +-10000 */
  cpBefore: number;
  cpAfter: number;
  mateBefore: number | null;
  mateAfter: number | null;
  /** Centipawn loss for the mover on this ply (capped to [0..1000], 0 for book/forced) */
  cpLoss: number;
  /** Win% from the perspective of the mover (or tracked user for user moves) */
  winBefore: number;
  winAfter: number;
  winLoss: number;
  /** Move accuracy [0..100], null for book/forced moves excluded from game accuracy */
  accuracy: number | null;
  classification: MoveClassification;
  evalSource: EvalSource;
  bestMoveUci?: string;
  bestMoveSan?: string;
  opponentBestResponseUci?: string;
  opponentBestResponseSan?: string;
  pvLineUci?: string[];
  replyPvLineUci?: string[];
  secondBestCp?: number;
  secondBestMate?: number | null;
  secondBestMoveUci?: string;
  secondBestWinPct?: number;
  alternativeGoodMovesUci?: string[];
  greatMoveWinGap?: number;
  greatMoveSpecial?: 'sacrifice' | 'mate' | null;
  clockSeconds: number | null;
  timeSpentSeconds: number | null;
  phase: GamePhase;
  pieceInvolved: string;
  moveKind: MoveKind;
  isForced: boolean;
  isTheory: boolean;
  mistakeAnnotation?: MistakeAnnotation;
}

export interface AnalyzedGame {
  gameId: string;
  platform: ChessPlatform;
  timeClass: TimeClass;
  username: string;
  userColor: PlayerColor;
  opponentName: string;
  userRating: number;
  opponentRating: number;
  result: GameResult;
  termination: string;
  speed: GameSpeed;
  rated?: boolean;
  createdAt: number; // timestamp ms
  eco: string;
  openingName: string;
  initialClockSeconds: number;
  incrementSeconds: number;
  pgn: string;
  hasLichessEvals: boolean;
  evalSource: EvalSource;
  engineVersion?: string;
  analysisDepth?: number;
  engineBackend?: 'stockfish' | 'fallback' | 'lichess';
  userAccuracy: number;
  opponentAccuracy: number;
  userAcpl: number;
  opponentAcpl: number;
  openingAccuracy15: number;
  firstOutOfBookMove: number | null;
  reachedPlus2: boolean;
  convertedPlus2: boolean;
  hadEndgame: boolean;
  lostEndgame: boolean;
  inaccuracies: number;
  mistakes: number;
  blunders: number;
  moves: AnalyzedMove[];
}

export interface TrainingPuzzle {
  id: string;
  gameId: string;
  platform?: ChessPlatform;
  timeClass?: TimeClass;
  ply: number;
  moveNumber: number;
  fen: string;
  userColor: PlayerColor;
  playedMoveSan: string;
  playedMoveUci: string;
  bestMoveSan: string;
  bestMoveUci: string;
  alternativeGoodMovesUci: string[];
  /** Sequence of moves [userBest1, opponentReply1, userBest2, opponentReply2, userBest3] */
  solutionLineUci: string[];
  solutionLineSan: string[];
  cpBefore: number;
  winBefore: number;
  winAfterPlayed: number;
  winDiffOverSecondBest: number;
  classification: 'Mistake' | 'Blunder';
  theme: TacticalSubTheme;
  themeLabelAr: string;
  themeLabelEn?: string;
  categoryLabelAr: string;
  categoryLabelEn?: string;
  phase: GamePhase;
  difficulty: 'easy' | 'medium' | 'hard';
  eco: string;
  openingName: string;
  explanationAr: string;
  explanationEn?: string;
  opponentName: string;
  gameDate: number;
  // Spaced Repetition (SRS)
  intervalDays: number; // 0, 1, 3, 7
  nextReviewAt: number; // timestamp ms
  attempts: number;
  successes: number;
  totalTimeSpentMs: number;
  lastAttemptAt: number | null;
  lastSolvedAt?: number | null;
  solveCount?: number;
  lastRevealedAt?: number | null;
  requeuedAt?: number | null;
}

export interface TrainingRecommendation {
  priority: number;
  id: string;
  title: string;
  problemDescription: string;
  sampleSize: number;
  isLowSample: boolean;
  evidenceText: string;
  evidenceMetricLabel: string;
  evidenceGameIds: string[];
  suggestedExerciseTitle: string;
  linkedTheme?: TacticalSubTheme;
  linkedPhase?: GamePhase;
  linkedPuzzleIds: string[];
  successMetric: string;
}

export interface RegretMoment {
  rank: number;
  id: string;
  gameId: string;
  platform?: ChessPlatform;
  timeClass?: TimeClass;
  opponentName: string;
  gameDate: number;
  moveNumber: number;
  ply: number;
  userColor: PlayerColor;
  fenBefore: string;
  playedMoveSan: string;
  playedMoveUci: string;
  bestMoveSan: string;
  bestMoveUci: string;
  opponentReplyUci: string;
  opponentReplySan: string;
  winBefore: number;
  winAfter: number;
  winDrop: number;
  cpBefore: number;
  cpAfter: number;
  explanationAr: string;
  explanationEn?: string;
  speed: GameSpeed;
  eco: string;
}

export interface FetchFilterOptions {
  username: string;
  chessComUsername?: string;
  maxGames: number;
  speeds: GameSpeed[];
  color: 'all' | PlayerColor;
  ratedFilter?: RatedFilterMode;
  periodDays: 'all' | 0 | 7 | 30 | 90 | 365;
  stockfishDepth: number;
  sinceTimestampMs?: number;
  isSyncLatest?: boolean;
}

export interface ExplorerCandidateLine {
  multipv: 1 | 2 | 3;
  uci: string;
  san: string;
  evalText: string; // e.g. "+0.6", "-1.2", "#3"
  cp: number | null; // from White's perspective
  mate: number | null; // from White's perspective
  pvUci: string[];
  pvSan: string[];
}
