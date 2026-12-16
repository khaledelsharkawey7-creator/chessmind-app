import {
  normalizeOpeningSan,
  OPENING_PERSONALITY_DICTIONARY,
} from './openingPersonality';
import {
  isPositionInOpeningPrefix,
  OPENING_KNOWLEDGE_ENTRIES,
  registerEcoLinesIntoPositionPrefix,
} from './openingKnowledge';

/**
 * Curated ECO / Opening Theory Book (A00–E99).
 * Each entry is a space-separated SAN sequence from ply 1.
 * Every prefix from ply 1..k of every line is automatically indexed into the
 * prefix tree (`OPENING_BOOK_PREFIX_SET`) so any ply matching a known ECO
 * theory sequence from move 1 until the first out-of-book move is classified as `Book`.
 */
export const ECO_OPENING_THEORY_LINES: readonly string[] = [
  // =========================================================================
  // A00–A39: Flank Openings (Réti, English, Bird, Nimzo-Larsen, Benko, etc.)
  // =========================================================================
  'Nf3 d5 c4 d4 e3 Nc6 exd4 Nxd4',
  'Nf3 d5 c4 e6 g3 Nf6 Bg2 Be7 O-O O-O',
  'Nf3 d5 c4 c6 g3 Nf6 Bg2 Bf5',
  'Nf3 d5 c4 dxc4 e3 Nf6 Bxc4 e6',
  'Nf3 d5 g3 Nf6 Bg2 c6 O-O Bf5',
  'Nf3 d5 g3 c6 Bg2 Bf5 O-O e6',
  'Nf3 d5 d4 Nf6 c4 e6 Nc3 Be7',
  'Nf3 d5 d4 Nf6 c4 c6 Nc3 e6',
  'Nf3 d5 b3 Nf6 Bb2 e6 e3 Be7',
  'Nf3 Nf6 c4 g6 Nc3 Bg7 e4 d6 d4 O-O',
  'Nf3 Nf6 c4 e6 g3 d5 Bg2 Be7 O-O O-O',
  'Nf3 Nf6 c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7',
  'Nf3 Nf6 g3 g6 Bg2 Bg7 O-O O-O d3 d6',
  'Nf3 Nf6 g3 d5 Bg2 c6 O-O Bf5',
  'Nf3 Nf6 d4 d5 c4 e6 Nc3 Be7',
  'Nf3 Nf6 d4 g6 c4 Bg7 Nc3 O-O',
  'Nf3 Nf6 d4 e6 c4 b6 g3 Bb7 Bg2',
  'Nf3 c5 c4 Nc6 Nc3 g6 g3 Bg7 Bg2',
  'Nf3 c5 g3 Nc6 Bg2 g6 O-O Bg7',
  'Nf3 c5 e4 Nc6 d4 cxd4 Nxd4 Nf6',
  'Nf3 e6 c4 d5 g3 Nf6 Bg2 Be7',
  'Nf3 g6 e4 Bg7 d4 d6 Nc3 Nf6',
  'Nf3 d6 d4 Nf6 c4 g6 Nc3 Bg7',
  'Nf3 c6 c4 d5 e3 Nf6 Nc3',
  'Nf3 f5 d4 Nf6 g3 e6 Bg2',

  // English Opening (1.c4)
  'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 Bb4 Bg2 O-O',
  'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5',
  'c4 e5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6',
  'c4 e5 Nc3 Nc6 Nf3 f5 d4 e4',
  'c4 e5 Nc3 Bb4 Nd5 Be7 Nf3 d6',
  'c4 e5 g3 Nf6 Bg2 d5 cxd5 Nxd5 Nc3',
  'c4 e5 g3 Nc6 Bg2 g6 Nc3 Bg7',
  'c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 Nf3 Nf6',
  'c4 c5 Nc3 Nc6 Nf3 Nf6 d4 cxd4 Nxd4',
  'c4 c5 Nf3 Nf6 Nc3 d5 cxd5 Nxd5',
  'c4 c5 Nf3 Nf6 g3 d5 cxd5 Nxd5 Bg2 Nc6',
  'c4 Nf6 Nc3 e6 e4 d5 e5 d4',
  'c4 Nf6 Nc3 e6 Nf3 d5 d4 Be7',
  'c4 Nf6 Nc3 e6 Nf3 Bb4 Qc2 O-O',
  'c4 Nf6 Nc3 g6 e4 d6 d4 Bg7',
  'c4 Nf6 Nc3 c5 g3 d5 cxd5 Nxd5',
  'c4 Nf6 g3 g6 Bg2 Bg7 Nc3 O-O',
  'c4 e6 Nc3 d5 d4 Nf6 Nf3 Be7',
  'c4 e6 Nf3 d5 g3 Nf6 Bg2 Be7',
  'c4 c6 Nf3 d5 e3 Nf6 Nc3 e6',
  'c4 g6 Nc3 Bg7 g3 Nf6 Bg2 O-O',
  'c4 f5 Nc3 Nf6 g3 e6 Bg2',
  'c4 d6 Nc3 e5 Nf3 Nf6',
  'c4 b6 Nc3 Bb7 e4 e6',

  // Bird, Nimzo-Larsen, King's Fianchetto, Van Geet, Polish, Minor A00
  'f4 d5 Nf3 Nf6 e3 g6 b3 Bg7 Bb2',
  'f4 d5 Nf3 Nf6 e3 e6 b3 Be7 Bb2',
  'f4 d5 Nf3 c5 e3 Nc6 Bb5',
  'f4 e5 fxe5 d6 exd6 Bxd6 Nf3',
  'f4 Nf6 Nf3 g6 b3 Bg7 Bb2',
  'f4 c5 Nf3 Nc6 e3 g6',
  'b3 e5 Bb2 Nc6 e3 Nf6 Bb5',
  'b3 d5 Bb2 Nf6 e3 e6 Nf3',
  'b3 Nf6 Bb2 g6 e3 Bg7',
  'b3 c5 Bb2 Nc6 e3 e5',
  'b3 e6 Bb2 Nf6 e3 d5',
  'g3 d5 Bg2 Nf6 Nf3 e6 O-O Be7',
  'g3 e5 Bg2 d5 d3 Nf6 Nf3 Nc6',
  'g3 Nf6 Bg2 g6 d4 Bg7',
  'g3 c5 Bg2 Nc6 Nf3 g6',
  'Nc3 d5 e4 d4 Nce2 e5',
  'Nc3 d5 d4 Nf6 Bf4',
  'Nc3 e5 Nf3 Nc6 d4 exd4 Nxd4',
  'Nc3 Nf6 e4 e5 Nf3 Nc6',
  'Nc3 c5 Nf3 Nc6 d4 cxd4 Nxd4',
  'b4 e5 Bb2 Bxb4 Bxe5 Nf6',
  'b4 d5 Bb2 Nf6 e3 e6',
  'b4 Nf6 Bb2 e6 b5 d5',
  'e3 d5 d4 Nf6 Nf3 e6',
  'e3 e5 d4 exd4 exd4 d5',
  'd3 d5 Nf3 Nf6 g3 g6 Bg2 Bg7',
  'd3 e5 Nf3 Nc6 g3 d5 Bg2',
  'c3 d5 d4 Nf6 Nf3',

  // =========================================================================
  // A40–A99: 1.d4 Non-d5 (Indian, Benoni, Benko, Dutch, Trompowsky, London)
  // =========================================================================
  'd4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6 e4 g6 Nf3 Bg7',
  'd4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6 Nf3 g6',
  'd4 Nf6 c4 c5 d5 b5 cxb5 a6 bxa6 Bxa6 Nc3 d6',
  'd4 Nf6 c4 c5 Nf3 cxd4 Nxd4 e6 Nc3 Nc6',
  'd4 Nf6 c4 d6 Nc3 Nbd7 e4 e5 Nf3 Be7',
  'd4 Nf6 c4 d6 Nc3 e5 Nf3 Nbd7 e4 Be7',
  'd4 Nf6 c4 e5 dxe5 Ng4 Bf4 Nc6 Nf3 Bb4+',
  'd4 Nf6 c4 e5 dxe5 Ne4',
  'd4 Nf6 c4 Nc6 Nc3 e5 d5 Ne7',
  'd4 Nf6 Nf3 g6 g3 Bg7 Bg2 O-O O-O d6',
  'd4 Nf6 Nf3 g6 c4 Bg7 Nc3 O-O e4 d6',
  'd4 Nf6 Nf3 g6 Bf4 Bg7 e3 O-O Be2 d6',
  'd4 Nf6 Nf3 e6 Bg5 h6 Bh4 c5 e3',
  'd4 Nf6 Nf3 e6 Bf4 d5 e3 c5 c3',
  'd4 Nf6 Nf3 e6 c4 b6 g3 Bb7 Bg2 Be7',
  'd4 Nf6 Nf3 e6 c4 d5 Nc3 Be7',
  'd4 Nf6 Nf3 d5 Bf4 e6 e3 c5 c3 Nc6',
  'd4 Nf6 Nf3 d5 c4 e6 Nc3 Be7',
  'd4 Nf6 Nf3 d5 c4 c6 Nc3 e6',
  'd4 Nf6 Nf3 c5 d5 e6 Nc3 exd5 cxd5 d6',
  'd4 Nf6 Nf3 b6 g3 Bb7 Bg2 e6 O-O Be7',
  'd4 Nf6 Nf3 d6 c4 Nbd7 Nc3 e5',
  'd4 Nf6 Bg5 Ne4 Bf4 d5 e3 c5',
  'd4 Nf6 Bg5 Ne4 h4 c5 d5 Qb6',
  'd4 Nf6 Bg5 e6 e4 h6 Bxf6 Qxf6',
  'd4 Nf6 Bg5 d5 e3 c5 Bxf6',
  'd4 Nf6 Bg5 c5 d5 Qb6 Nc3',
  'd4 Nf6 Bf4 d5 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6',
  'd4 Nf6 Bf4 e6 e3 c5 c3 Nc6 Nd2 d5',
  'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6',
  'd4 Nf6 Bf4 c5 e3 Qb6 Nc3',
  'd4 Nf6 Nc3 d5 Bf4 e6 e3 Bd6',
  'd4 Nf6 Nc3 d5 Bg5 Bf5 e3 e6',
  'd4 f5 c4 Nf6 g3 e6 Bg2 Be7 Nf3 O-O O-O d6',
  'd4 f5 c4 Nf6 g3 e6 Bg2 Be7 Nf3 O-O O-O d5',
  'd4 f5 c4 Nf6 g3 g6 Bg2 Bg7 Nf3 O-O O-O d6',
  'd4 f5 g3 Nf6 Bg2 g6 Nf3 Bg7 O-O O-O',
  'd4 f5 g3 Nf6 Bg2 e6 Nf3 Be7 O-O O-O',
  'd4 f5 Nf3 Nf6 g3 e6 Bg2 Be7 O-O O-O',
  'd4 f5 Bg5 h6 Bh4 g5 Bg3',
  'd4 e6 c4 Nf6 Nc3 Bb4 e3 O-O',
  'd4 e6 c4 d5 Nc3 Nf6 Nf3 Be7',
  'd4 e6 c4 f5 g3 Nf6 Bg2 Be7',
  'd4 e6 Nf3 Nf6 c4 d5 Nc3 Be7',
  'd4 e6 e4 d5 Nc3 Nf6',
  'd4 e6 Bf4 d5 e3 c5 c3 Nc6',
  'd4 g6 c4 Bg7 Nc3 d6 e4 Nf6 Nf3 O-O',
  'd4 g6 e4 Bg7 Nc3 d6 Nf3 Nf6',
  'd4 d6 c4 e5 Nf3 e4 Ng5 f5',
  'd4 d6 e4 Nf6 Nc3 g6 Nf3 Bg7',
  'd4 d6 Nf3 Nf6 c4 g6 Nc3 Bg7',
  'd4 c5 d5 Nf6 Nc3 g6 e4 d6',
  'd4 c5 d5 e5 e4 d6 Nc3',
  'd4 c5 dxc5 e6 Nc3 Bxc5',
  'd4 c6 c4 d5 Nf3 Nf6 Nc3 e6',
  'd4 c6 e4 d5 Nc3 dxe4 Nxe4',
  'd4 b6 e4 Bb7 Bd3 e6 Nf3',
  'd4 Nc6 d5 Ne5 e4 Ng6',

  // =========================================================================
  // B00–B19: Semi-Open Games (Scandinavian, Alekhine, Modern, Pirc, Caro-Kann)
  // =========================================================================
  // B00 Uncommon 1.e4 replies (Owen, Nimzowitsch, St. George)
  'e4 b6 d4 Bb7 Bd3 e6 Nf3',
  'e4 Nc6 d4 d5 e5 Bf5 Nf3 e6',
  'e4 Nc6 Nf3 d6 d4 Nf6 Nc3',
  'e4 Nc6 Nf3 e5 Bb5',
  'e4 a6 d4 b5 Nf3 Bb7 Bd3',

  // B01 Scandinavian Defense
  'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6',
  'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 Bf5',
  'e4 d5 exd5 Qxd5 Nc3 Qd6 d4 Nf6 Nf3 c6',
  'e4 d5 exd5 Qxd5 Nc3 Qd8 d4 Nf6 Nf3',
  'e4 d5 exd5 Nf6 d4 Nxd5 Nf3 Bg4 Be2 e6',
  'e4 d5 exd5 Nf6 d4 Nxd5 c4 Nb6 Nf3',
  'e4 d5 exd5 Nf6 c4 c6 d4 cxd5 Nc3',
  'e4 d5 exd5 Nf6 Bb5+ Bd7 Bc4 Bg4',
  'e4 d5 Nc3 d4 Nce2 e5',

  // B02–B05 Alekhine's Defense
  'e4 Nf6 e5 Nd5 d4 d6 Nf3 Bg4 Be2 e6',
  'e4 Nf6 e5 Nd5 d4 d6 Nf3 dxe5 Nxe5 c6',
  'e4 Nf6 e5 Nd5 d4 d6 c4 Nb6 exd6 cxd6 Nc3',
  'e4 Nf6 e5 Nd5 c4 Nb6 d4 d6 f4 dxe5 fxe5',
  'e4 Nf6 e5 Nd5 c4 Nb6 c5 Nd5 Bc4',
  'e4 Nf6 Nc3 d5 exd5 Nxd5 Nf3',
  'e4 Nf6 Nc3 e5 Nf3 Nc6',
  'e4 Nf6 d3 d5 Nd2 e5',

  // B06 Modern Defense
  'e4 g6 d4 Bg7 Nc3 d6 Nf3 a6 Be2',
  'e4 g6 d4 Bg7 Nc3 d6 Be3 c6 Qd2',
  'e4 g6 d4 Bg7 Nc3 c6 Nf3 d5',
  'e4 g6 d4 Bg7 Nf3 d6 Bc4 Nf6',
  'e4 g6 d4 Bg7 c4 d6 Nc3 Nf6',

  // B07–B09 Pirc Defense
  'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O O-O',
  'e4 d6 d4 Nf6 Nc3 g6 f4 Bg7 Nf3 O-O Bd3',
  'e4 d6 d4 Nf6 Nc3 g6 f4 Bg7 Nf3 c5 dxc5 Qa5',
  'e4 d6 d4 Nf6 Nc3 g6 Be3 c6 Qd2 b5',
  'e4 d6 d4 Nf6 Nc3 g6 Bc4 Bg7 Qe2',
  'e4 d6 d4 Nf6 Nc3 e5 Nf3 Nbd7',
  'e4 d6 d4 Nf6 Nc3 c6 Nf3',

  // B10–B19 Caro-Kann Defense
  'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3',
  'e4 c6 d4 d5 e5 Bf5 Nc3 e6 g4 Bg6 Nge2',
  'e4 c6 d4 d5 e5 Bf5 h4 h5 Bd3 Bxd3 Qxd3',
  'e4 c6 d4 d5 e5 Bf5 c3 e6 Nf3 c5',
  'e4 c6 d4 d5 e5 c5 dxc5 e6 Nf3 Bxc5',
  'e4 c6 d4 d5 e5 c5 c3 Nc6 Nf3 Bg4',
  'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7',
  'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Nf3 Ngf6 Nxf6+ Nxf6',
  'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Ng5 Ngf6 Bd3 e6 N1f3',
  'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Nxf6+ exf6 c3 Bd6',
  'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Nxf6+ gxf6 c3 Bf5',
  'e4 c6 d4 d5 Nd2 dxe4 Nxe4 Bf5 Ng3 Bg6',
  'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4',
  'e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 Nf3 Be7',
  'e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 Nc6 Bg5',
  'e4 c6 d4 d5 f3 dxe4 fxe4 e5 Nf3',
  'e4 c6 Nc3 d5 Nf3 Bg4 h3 Bxf3 Qxf3 Nf6',
  'e4 c6 Nc3 d5 Nf3 dxe4 Nxe4 Nf6 Nxf6+ exf6',
  'e4 c6 c4 d5 exd5 cxd5 cxd5 Nf6',
  'e4 c6 Nf3 d5 Nc3 Bg4 h3 Bxf3 Qxf3',

  // =========================================================================
  // B20–B99: Sicilian Defense (1.e4 c5)
  // =========================================================================
  // Anti-Sicilians: Alapin, Closed, Grand Prix, Morra, Wing, Bowdler, Moscow, Rossolimo
  'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4',
  'e4 c5 c3 d5 exd5 Qxd5 d4 Nf6 Nf3 e6 Be2',
  'e4 c5 c3 d5 exd5 Qxd5 d4 Nc6 Nf3 Bg4',
  'e4 c5 c3 e6 d4 d5 exd5 exd5 Nf3 Nc6',
  'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6 Be3',
  'e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7 Bb5 Nd4',
  'e4 c5 Nc3 Nc6 Nge2 Nf6 d4 cxd4 Nxd4',
  'e4 c5 Nc3 Nc6 Bb5 Nd4 Nf3',
  'e4 c5 Nc3 d6 g3 Nc6 Bg2 g6 d3 Bg7',
  'e4 c5 Nc3 d6 f4 Nc6 Nf3 g6',
  'e4 c5 Nc3 e6 Nf3 Nc6 d4 cxd4 Nxd4',
  'e4 c5 Nc3 e6 g3 d5 exd5 exd5',
  'e4 c5 f4 d5 exd5 Nf6 Bb5+ Bd7',
  'e4 c5 f4 Nc6 Nf3 g6 Bc4 Bg7',
  'e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 d6 Bc4',
  'e4 c5 d4 cxd4 c3 Nf6 e5 Nd5 Nf3 Nc6',
  'e4 c5 d4 cxd4 Nf3 Nc6 Nxd4 Nf6 Nc3',
  'e4 c5 Bc4 e6 Nc3 a6 a4 Nc6',
  'e4 c5 Bc4 Nc6 Nf3 e6 O-O',
  'e4 c5 b4 cxb4 a3 d5 exd5 Qxd5',
  'e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7 O-O Nc6',
  'e4 c5 Nf3 d6 Bb5+ Nd7 d4 cxd4 Qxd4',
  'e4 c5 Nf3 d6 c3 Nf6 Be2 Nc6',
  'e4 c5 Nf3 Nc6 Bb5 g6 O-O Bg7 Re1 Nf6',
  'e4 c5 Nf3 Nc6 Bb5 e6 O-O Nge7 Re1',
  'e4 c5 Nf3 Nc6 Bb5 d6 O-O Bd7 Re1',
  'e4 c5 Nf3 Nc6 c3 Nf6 e5 Nd5 d4',
  'e4 c5 Nf3 e6 c3 Nf6 e5 Nd5 d4',
  'e4 c5 Nf3 e6 b3 b6 Bb2 Bb7',
  'e4 c5 Nf3 e6 g3 Nc6 Bg2',
  'e4 c5 Nf3 g6 d4 cxd4 Nxd4 Bg7 Nc3 Nc6',
  'e4 c5 Nf3 g6 c4 Bg7 d4 cxd4 Nxd4 Nc6',
  'e4 c5 Nf3 a6 c4 Nc6 d4 cxd4 Nxd4',
  'e4 c5 Nf3 Nf6 e5 Nd5 Nc3 e6',
  'e4 c5 g3 Nc6 Bg2 g6 d3 Bg7',
  'e4 c5 d3 Nc6 g3 g6 Bg2 Bg7',

  // Open Sicilian: Najdorf, Dragon, Classical, Scheveningen (2...d6)
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e6 f3 b5 Qd2',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Qb6',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7 O-O',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e6 Bb3 b5',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 f3 e5 Nb3 Be6',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 h3 e5 Nde2',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 a4 e5 Nf3',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be2 Bg7 O-O O-O Be3 Nc6',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6 Bg5 e6 Qd2 Be7 O-O-O',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6 Bc4 e6 Be3 Be7',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6 Be2 e5 Nb3 Be7',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6 Be2 a6 O-O Be7',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6 g4 h6 h4 Nc6',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6 Be3 a6 f3',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 f3 e5 Nb3 Be6',
  'e4 c5 Nf3 d6 d4 cxd4 Qxd4 Nc6 Bb5 Bd7',

  // Open Sicilian: Sveshnikov, Kalashnikov, Accelerated Dragon, Classical (2...Nc6)
  'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6 Bg5 a6 Na3 b5',
  'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 d6 Bg5 e6 Qd2',
  'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e6 Ndb5 Bb4 a3 Bxc3+',
  'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 e5 Nb5 d6 c4 a6 N5c3',
  'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 c4 Bg7 Be3 Nf6 Nc3 O-O',
  'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 Nc3 Bg7 Be3 Nf6 Bc4 O-O',
  'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 e6 Nc3 Qc7 Be3 a6',
  'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 e6 Nc3 a6 Be2 Qc7',
  'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Qc7 Nc3 e6 Be3 a6',
  'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Qb6 Nb3 Nf6 Nc3',

  // Open Sicilian: Taimanov, Kan, Four Knights (2...e6)
  'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3 a6 Be2 Nf6',
  'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nb5 d6 c4 Nf6 N1c3 a6',
  'e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6 Bd3 Bc5 Nb3 Ba7',
  'e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6 Nc3 Qc7 Bd3 Nf6',
  'e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6 c4 Nf6 Nc3 Bb4',
  'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6 Ndb5 Bb4 a3 Bxc3+',
  'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nf6 Nc3 d6 Be2',

  // =========================================================================
  // C00–C19: French Defense (1.e4 e6)
  // =========================================================================
  'e4 e6 d4 d5 exd5 exd5 Nf3 Nf6 Bd3 Bd6 O-O O-O',
  'e4 e6 d4 d5 exd5 exd5 c4 Nf6 Nc3 Be7',
  'e4 e6 d4 d5 exd5 exd5 Nc3 Nf6 Bd3 Nc6',
  'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4',
  'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Bd7 Be2',
  'e4 e6 d4 d5 e5 c5 c3 Qb6 Nf3 Bd7',
  'e4 e6 d4 d5 e5 c5 Nf3 Nc6 Bd3 cxd4',
  'e4 e6 d4 d5 Nd2 Nf6 e5 Nfd7 Bd3 c5 c3 Nc6',
  'e4 e6 d4 d5 Nd2 c5 exd5 Qxd5 Ngf3 cxd4 Bc4 Qd6',
  'e4 e6 d4 d5 Nd2 c5 exd5 exd5 Ngf3 Nc6 Bb5 Bd6',
  'e4 e6 d4 d5 Nd2 dxe4 Nxe4 Nd7 Nf3 Ngf6',
  'e4 e6 d4 d5 Nd2 Be7 Ngf3 Nf6 e5 Nfd7',
  'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7',
  'e4 e6 d4 d5 Nc3 Nf6 Bg5 dxe4 Nxe4 Be7 Bxf6',
  'e4 e6 d4 d5 Nc3 Nf6 Bg5 Bb4 e5 h6 Bd2',
  'e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7 f4 c5 Nf3 Nc6',
  'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7',
  'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Qc7',
  'e4 e6 d4 d5 Nc3 Bb4 exd5 exd5 Bd3 Nc6',
  'e4 e6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Nf3 Ngf6',
  'e4 e6 d4 d5 Nc3 dxe4 Nxe4 Bd7 Nf3 Bc6',
  'e4 e6 d3 d5 Nd2 Nf6 Ngf3 c5 g3 Nc6',
  'e4 e6 Nf3 d5 Nc3 Nf6 e5 Nfd7 d4 c5',
  'e4 e6 Nf3 d5 e5 c5 b4 cxb4 d4',
  'e4 e6 Qe2 c5 Nf3 Nc6 g3',

  // =========================================================================
  // C20–C99: Open Games (1.e4 e5)
  // =========================================================================
  // Center Game, Danish, Bishop's, Vienna, King's Gambit
  'e4 e5 d4 exd4 Qxd4 Nc6 Qe3 Nf6 Nc3 Bb4',
  'e4 e5 d4 exd4 c3 dxc3 Bc4 cxb2 Bxb2',
  'e4 e5 d4 exd4 c3 d5 exd5 Qxd5 cxd4',
  'e4 e5 Bc4 Nf6 d3 c6 Nf3 d5 Bb3',
  'e4 e5 Bc4 Nf6 d3 Bc5 Nf3 d6 c3',
  'e4 e5 Bc4 Nf6 Nc3 Nxe4 Qh5 Nd6 Bb3',
  'e4 e5 Bc4 Bc5 Nf3 Nc6 c3 Nf6 d3',
  'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3',
  'e4 e5 Nc3 Nf6 Bc4 Nxe4 Qh5 Nd6 Bb3 Nc6',
  'e4 e5 Nc3 Nf6 g3 d5 exd5 Nxd5 Bg2',
  'e4 e5 Nc3 Nc6 Bc4 Nf6 d3 Bc5',
  'e4 e5 Nc3 Nc6 f4 exf4 Nf3 g5',
  'e4 e5 Nc3 Bc5 Nf3 d6 Na4',
  'e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5',
  'e4 e5 f4 exf4 Nf3 d5 exd5 Nf6',
  'e4 e5 f4 exf4 Nf3 Be7 Bc4 Nf6',
  'e4 e5 f4 exf4 Bc4 Nf6 Nc3 c6',
  'e4 e5 f4 Bc5 Nf3 d6 c3 Nf6',
  'e4 e5 f4 d5 exd5 e4 d3 Nf6',
  'e4 e5 f4 d5 exd5 c6 Nc3 exf4',

  // Philidor, Petrov, Latvian, Elephant, Ponziani
  'e4 e5 Nf3 d6 d4 exd4 Nxd4 Nf6 Nc3 Be7',
  'e4 e5 Nf3 d6 d4 Nf6 Nc3 Nbd7 Bc4 Be7',
  'e4 e5 Nf3 d6 Bc4 Be7 c3 Nf6 d3',
  'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3',
  'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 Nc3 Nxc3 dxc3',
  'e4 e5 Nf3 Nf6 d4 Nxe4 Bd3 d5 Nxe5 Bd6',
  'e4 e5 Nf3 Nf6 Nc3 Nc6 Bb5 Bb4 O-O O-O',
  'e4 e5 Nf3 Nf6 Bc4 Nxe4 Nc3 Nxc3 dxc3',
  'e4 e5 Nf3 Nc6 c3 Nf6 d4 Nxe4 d5',
  'e4 e5 Nf3 Nc6 c3 d5 Qa4 f6',

  // Scotch & Four Knights & Three Knights
  'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7',
  'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7',
  'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Nxc6 Qf6',
  'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qh4 Nc3 Bb4',
  'e4 e5 Nf3 Nc6 d4 exd4 Bc4 Nf6 e5 d5 Bb5 Ne4',
  'e4 e5 Nf3 Nc6 d4 exd4 Bc4 Bc5 c3 Nf6',
  'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O d3 d6',
  'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Nd4 Nxd4 exd4',
  'e4 e5 Nf3 Nc6 Nc3 Nf6 d4 exd4 Nxd4 Bb4 Nxc6 bxc6',
  'e4 e5 Nf3 Nc6 Nc3 Nf6 Bc4 Nxe4 Nxe4 d5',
  'e4 e5 Nf3 Nc6 Nc3 g6 d4 exd4 Nxd4 Bg7',
  'e4 e5 Nf3 Nc6 Nc3 Bc5 Nxe5 Nxe5 d4',

  // Italian Game (C50–C59)
  'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O',
  'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 a6 O-O Ba7',
  'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2',
  'e4 e5 Nf3 Nc6 Bc4 Bc5 d3 Nf6 c3 d6 O-O',
  'e4 e5 Nf3 Nc6 Bc4 Bc5 d3 Nf6 Nc3 d6',
  'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 d6 c3',
  'e4 e5 Nf3 Nc6 Bc4 Bc5 Nc3 Nf6 d3 d6',
  'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4',
  'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Be7 d4',
  'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6 bxc6',
  'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 Kxf7 Qf3+',
  'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 b5 Bf1',
  'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5 c3 d6 O-O',
  'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O',
  'e4 e5 Nf3 Nc6 Bc4 Nf6 d4 exd4 O-O Nxe4 Re1 d5',
  'e4 e5 Nf3 Nc6 Bc4 Nf6 Nc3 Nxe4 Nxe4 d5',
  'e4 e5 Nf3 Nc6 Bc4 Be7 d4 d6 O-O Nf6',
  'e4 e5 Nf3 Nc6 Bc4 d6 c3 Be7 d4',

  // Ruy Lopez (C60–C99)
  'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O',
  'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3 d5',
  'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 d4 b5 Bb3 d5 dxe5 Be6',
  'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Bc5 c3 b5 Bb3 d6',
  'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 d3 b5 Bb3 Be7 O-O',
  'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 Nc3 b5 Bb3 Be7',
  'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6 O-O Bd7 c3',
  'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 b5 Bb3 Na5',
  'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O f6 d4',
  'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O Qd6 d3',
  'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 d4 exd4 Qxd4 Qxd4 Nxd4',
  'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5',
  'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 Re1 Nd6 Nxe5 Be7',
  'e4 e5 Nf3 Nc6 Bb5 Nf6 d3 Bc5 c3 O-O O-O',
  'e4 e5 Nf3 Nc6 Bb5 Nf6 d3 d6 c3 g6',
  'e4 e5 Nf3 Nc6 Bb5 Bc5 c3 Nf6 O-O O-O',
  'e4 e5 Nf3 Nc6 Bb5 d6 d4 Bd7 Nc3 Nf6',
  'e4 e5 Nf3 Nc6 Bb5 f5 Nc3 fxe4 Nxe4 d5',
  'e4 e5 Nf3 Nc6 Bb5 Nge7 c3 g6 d4',
  'e4 e5 Nf3 Nc6 Bb5 Nd4 Nxd4 exd4 O-O',
  'e4 e5 Nf3 Nc6 Bb5 g6 c3 a6 Ba4',

  // =========================================================================
  // D00–D99: Closed Games (1.d4 d5) & Grünfeld Defense
  // =========================================================================
  'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6',
  'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6',
  'd4 d5 Bf4 c5 e3 Nc6 c3 Nf6 Nd2',
  'd4 d5 Bf4 e6 e3 Nf6 Nf3 c5 c3',
  'd4 d5 Nc3 Nf6 Bf4 e6 e3 c5 Nb5',
  'd4 d5 Nc3 Nf6 Bg5 Bf5 f3 e6',
  'd4 d5 Nf3 Nf6 e3 e6 Bd3 c5 c3 Nc6',
  'd4 d5 Nf3 Nf6 e3 Bf5 c4 e6 Nc3',
  'd4 d5 Nf3 Nf6 Bg5 e6 e3 Be7',
  'd4 d5 e3 Nf6 Bd3 e6 Nd2 c5 c3',
  'd4 d5 e4 dxe4 Nc3 Nf6 f3 exf3 Nxf3',

  // Queen's Gambit Declined, Accepted, Slav, Semi-Slav, Chigorin, Albin, Baltic, Catalan
  'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7 Rc1',
  'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 e3 c6 Nf3 Qa5',
  'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3 Bf5',
  'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 c6 Bd3',
  'd4 d5 c4 e6 Nc3 Nf6 Nf3 Be7 Bf4 O-O e3 Nbd7',
  'd4 d5 c4 e6 Nc3 Nf6 Nf3 Be7 Bg5 O-O e3 h6',
  'd4 d5 c4 e6 Nc3 Nf6 Nf3 c6 e3 Nbd7 Bd3 dxc4',
  'd4 d5 c4 e6 Nc3 Nf6 Nf3 Bb4 cxd5 exd5 Bg5',
  'd4 d5 c4 e6 Nc3 c5 cxd5 exd5 Nf3 Nc6 g3 Nf6',
  'd4 d5 c4 e6 Nc3 c6 Nf3 Nf6 e3 Nbd7 Bd3',
  'd4 d5 c4 e6 Nc3 Be7 Nf3 Nf6 Bf4 O-O',
  'd4 d5 c4 e6 Nf3 Nf6 g3 Be7 Bg2 O-O O-O',
  'd4 d5 c4 e6 Nf3 Nf6 g3 dxc4 Bg2',
  'd4 d5 c4 e6 Nf3 Nf6 Nc3 Be7 Bf4 O-O',
  'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6',
  'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4 Bxc4',
  'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 Bg5 dxc4 e4 b5',
  'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 Bg5 h6 Bh4 dxc4',
  'd4 d5 c4 c6 Nf3 Nf6 e3 Bf5 Nc3 e6',
  'd4 d5 c4 c6 Nf3 Nf6 e3 Bg4 h3 Bxf3 Qxf3',
  'd4 d5 c4 c6 cxd5 cxd5 Nc3 Nf6 Bf4 Nc6 e3',
  'd4 d5 c4 c6 Nc3 Nf6 Nf3 e6 e3 Nbd7',
  'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6',
  'd4 d5 c4 dxc4 Nf3 Nf6 Nc3 a6 e4 b5',
  'd4 d5 c4 dxc4 e4 Nf6 e5 Nd5 Bxc4',
  'd4 d5 c4 dxc4 e4 e5 Nf3 exd4 Bxc4',
  'd4 d5 c4 dxc4 e3 Nf6 Bxc4 e6 Nf3 c5',
  'd4 d5 c4 Nc6 Nc3 Nf6 Nf3 Bg4 cxd5 Nxd5',
  'd4 d5 c4 e5 dxe5 d4 Nf3 Nc6',
  'd4 d5 c4 Bf5 cxd5 Bxb1 Qa4+ c6',
  'd4 d5 c4 Nf6 cxd5 Nxd5 e4 Nf6 Nc3',

  // Grünfeld Defense (D70–D99)
  'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5',
  'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Bc4 c5',
  'd4 Nf6 c4 g6 Nc3 d5 Nf3 Bg7 Qb3 dxc4 Qxc4 O-O e4',
  'd4 Nf6 c4 g6 Nc3 d5 Nf3 Bg7 Bf4 O-O e3 c5',
  'd4 Nf6 c4 g6 Nc3 d5 Nf3 Bg7 Bg5 Ne4 cxd5 Nxg5',
  'd4 Nf6 c4 g6 Nc3 d5 Bf4 Bg7 e3 O-O',
  'd4 Nf6 c4 g6 g3 d5 Bg2 Bg7 Nf3 O-O cxd5 Nxd5',

  // =========================================================================
  // E00–E99: Indian Defenses (Catalan, Nimzo, Queen's Indian, Bogo, King's Indian)
  // =========================================================================
  // Catalan
  'd4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O dxc4 Qc2',
  'd4 Nf6 c4 e6 g3 d5 Bg2 dxc4 Nf3 a6 O-O Nc6',
  'd4 Nf6 c4 e6 g3 d5 Bg2 c6 Nf3 dxc4',
  'd4 Nf6 c4 e6 g3 Bb4+ Bd2 Be7 Bg2 d5',

  // Nimzo-Indian (E20–E59)
  'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5 O-O',
  'd4 Nf6 c4 e6 Nc3 Bb4 e3 c5 Bd3 Nc6 Nf3 Bxc3+ bxc3',
  'd4 Nf6 c4 e6 Nc3 Bb4 e3 b6 Bd3 Bb7 Nf3 O-O',
  'd4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3 b6',
  'd4 Nf6 c4 e6 Nc3 Bb4 Qc2 d5 cxd5 exd5 Bg5',
  'd4 Nf6 c4 e6 Nc3 Bb4 Qc2 c5 dxc5 O-O',
  'd4 Nf6 c4 e6 Nc3 Bb4 Nf3 c5 g3 Nc6 Bg2',
  'd4 Nf6 c4 e6 Nc3 Bb4 Nf3 b6 Bg5 Bb7 e3',
  'd4 Nf6 c4 e6 Nc3 Bb4 Nf3 O-O Bg5 h6 Bh4',
  'd4 Nf6 c4 e6 Nc3 Bb4 f3 d5 a3 Bxc3+ bxc3 c5',
  'd4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+ bxc3 c5 e3',
  'd4 Nf6 c4 e6 Nc3 Bb4 Bg5 h6 Bh4 c5 d5',
  'd4 Nf6 c4 e6 Nc3 Bb4 Bd2 O-O e3 d5',

  // Queen's Indian & Bogo-Indian (E10–E19)
  'd4 Nf6 c4 e6 Nf3 b6 g3 Ba6 b3 Bb4+ Bd2 Be7',
  'd4 Nf6 c4 e6 Nf3 b6 g3 Bb7 Bg2 Be7 O-O O-O Nc3 Ne4',
  'd4 Nf6 c4 e6 Nf3 b6 a3 Bb7 Nc3 d5 cxd5 Nxd5',
  'd4 Nf6 c4 e6 Nf3 b6 Nc3 Bb7 Bg5 Be7 e3',
  'd4 Nf6 c4 e6 Nf3 b6 e3 Bb7 Bd3 d5 O-O',
  'd4 Nf6 c4 e6 Nf3 Bb4+ Bd2 Qe7 g3 Nc6 Bg2',
  'd4 Nf6 c4 e6 Nf3 Bb4+ Bd2 Bxd2+ Qxd2 O-O',
  'd4 Nf6 c4 e6 Nf3 Bb4+ Nbd2 b6 a3 Bxd2+ Qxd2',

  // King's Indian Defense (E60–E99)
  'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7',
  'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 dxe5 dxe5 Qxd8 Rxd8',
  'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 Be3 Ng4 Bg5',
  'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 e5 d5 c6',
  'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 Nc6 Nge2 a6',
  'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f4 O-O Nf3 c5 d5 e6',
  'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Be2 O-O Bg5 c5 d5',
  'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 h3 O-O Be3 e5 d5',
  'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Be3 O-O f3',
  'd4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O Nbd7 Nc3 e5',
  'd4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O Nc6 Nc3 a6',
  'd4 Nf6 c4 g6 g3 Bg7 Bg2 O-O Nf3 d6 O-O Nbd7',
];

/**
 * Builds the normalized prefix Set from all ECO theory lines plus all entries
 * in `OPENING_PERSONALITY_DICTIONARY`, inserting every prefix from ply 1..k.
 */
function buildOpeningBookPrefixSet(): ReadonlySet<string> {
  const prefixes = new Set<string>();

  const insertSequence = (seq: string) => {
    const tokens = seq
      .trim()
      .split(/\s+/)
      .map(normalizeOpeningSan)
      .filter(Boolean);
    let prefix = '';
    for (let i = 0; i < tokens.length; i++) {
      prefix = i === 0 ? tokens[i] : `${prefix} ${tokens[i]}`;
      prefixes.add(prefix);
    }
  };

  for (const line of ECO_OPENING_THEORY_LINES) {
    insertSequence(line);
  }
  for (const key of Object.keys(OPENING_PERSONALITY_DICTIONARY)) {
    insertSequence(key);
  }
  for (const entry of OPENING_KNOWLEDGE_ENTRIES) {
    insertSequence(entry.moves.join(' '));
  }

  return prefixes;
}

export const OPENING_BOOK_PREFIX_SET: ReadonlySet<string> =
  buildOpeningBookPrefixSet();

let positionPrefixReady = false;
function ensureEcoPositionPrefixIndexed(): void {
  if (positionPrefixReady) return;
  positionPrefixReady = true;
  registerEcoLinesIntoPositionPrefix(ECO_OPENING_THEORY_LINES);
}

/**
 * Checks whether a single normalized SAN prefix sequence (from ply 1..k)
 * exists in the ECO / opening theory tree.
 */
export function isOpeningBookPrefix(moveHistorySan: readonly string[]): boolean {
  if (!moveHistorySan || moveHistorySan.length === 0) return false;
  const normalized = moveHistorySan
    .map(normalizeOpeningSan)
    .filter(Boolean);
  if (normalized.length === 0) return false;
  return OPENING_BOOK_PREFIX_SET.has(normalized.join(' '));
}

/**
 * Checks whether a normalized FEN position exists in the full transposition-proof
 * opening prefix tree (curated openingKnowledge + ECO theory lines, up to ply 14).
 */
export function isOpeningBookPosition(fenAfter: string): boolean {
  if (!fenAfter) return false;
  ensureEcoPositionPrefixIndexed();
  return isPositionInOpeningPrefix(fenAfter);
}

/**
 * Prefix-based & Transposition-Proof Book move classifier:
 * Walks the game sequentially from ply 1 (`index 0`) until the FIRST move
 * whose SAN prefix AND normalized board position (up to ply 14) are no longer
 * present in the ECO / curated opening theory tree.
 * Every move before that first deviation returns `true` (`Book`), and the first
 * out-of-book move plus all subsequent moves return `false`.
 */
export function classifyBookPliesByPrefix(
  movesSan: readonly string[],
  options?: { fensAfter?: readonly string[]; maxPositionPly?: number }
): boolean[] {
  const result: boolean[] = new Array(movesSan.length).fill(false);
  const fensAfter = options?.fensAfter;
  const maxPositionPly = options?.maxPositionPly ?? 14;
  if (fensAfter && fensAfter.length > 0) {
    ensureEcoPositionPrefixIndexed();
  }

  let stillInBook = true;
  let prefix = '';

  for (let i = 0; i < movesSan.length; i++) {
    if (!stillInBook) {
      result[i] = false;
      continue;
    }
    const cleanSan = normalizeOpeningSan(movesSan[i] || '');
    if (!cleanSan) {
      stillInBook = false;
      result[i] = false;
      continue;
    }
    prefix = i === 0 ? cleanSan : `${prefix} ${cleanSan}`;
    const ply = i + 1;
    const inSanPrefix = OPENING_BOOK_PREFIX_SET.has(prefix);
    const inTranspositionPrefix =
      !inSanPrefix &&
      ply <= maxPositionPly &&
      Boolean(fensAfter?.[i]) &&
      isPositionInOpeningPrefix(fensAfter![i]);

    if (inSanPrefix || inTranspositionPrefix) {
      result[i] = true;
    } else {
      stillInBook = false;
      result[i] = false;
    }
  }

  return result;
}
