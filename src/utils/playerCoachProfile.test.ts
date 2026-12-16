import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import {
  AnalyzedGame,
  AnalyzedMove,
  GameResult,
  PlayerColor,
  TacticalSubTheme,
} from '../types/chess';
import {
  buildPlayerCoachProfile,
  findFirstRecurringWeaknessPly,
  hashCoachSeed,
} from './playerCoachProfile';
import { evaluateMoveCoach } from './moveCoach';

const ARABIC_RE = /[\u0600-\u06FF]/;

function buildMoves(
  sans: string[],
  userColor: PlayerColor,
  overrides?: Partial<Record<number, Partial<AnalyzedMove>>>
): AnalyzedMove[] {
  const chess = new Chess();
  const moves: AnalyzedMove[] = [];
  for (let i = 0; i < sans.length; i++) {
    const fenBefore = chess.fen();
    const played = chess.move(sans[i]);
    if (!played) throw new Error(`Illegal test move ${sans[i]}`);
    const fenAfter = chess.fen();
    const ply = i + 1;
    const color: PlayerColor = played.color === 'w' ? 'white' : 'black';
    moves.push({
      ply,
      moveNumber: Math.floor(i / 2) + 1,
      color,
      isUserMove: color === userColor,
      san: played.san,
      uci: `${played.from}${played.to}${played.promotion || ''}`,
      fenBefore,
      fenAfter,
      cpBefore: 20,
      cpAfter: 20,
      mateBefore: null,
      mateAfter: null,
      cpLoss: 0,
      winBefore: 52,
      winAfter: 52,
      winLoss: 0,
      accuracy: 95,
      classification: 'Book',
      evalSource: 'Stockfish WASM',
      bestMoveUci: `${played.from}${played.to}${played.promotion || ''}`,
      bestMoveSan: played.san,
      clockSeconds: null,
      timeSpentSeconds: null,
      phase: 'opening',
      pieceInvolved: played.piece,
      moveKind: played.captured ? 'capture' : 'quiet',
      isForced: false,
      isTheory: true,
      ...(overrides?.[ply] ?? {}),
    });
  }
  return moves;
}

function makeMockGame(params: {
  gameId: string;
  userColor: PlayerColor;
  result: GameResult;
  sans: string[];
  eco: string;
  openingName: string;
  username?: string;
  userAccuracy?: number;
  blunderSubTheme?: TacticalSubTheme;
}): AnalyzedGame {
  const moves = buildMoves(params.sans, params.userColor);
  if (params.blunderSubTheme && moves.length >= 2) {
    const idx = moves.findIndex((m) => m.isUserMove);
    if (idx !== -1) {
      moves[idx] = {
        ...moves[idx],
        classification: 'Blunder',
        isTheory: false,
        cpLoss: 350,
        cpBefore: 20,
        cpAfter: -330,
        mistakeAnnotation: {
          category: 'blundered_tactic',
          categoryLabelAr: 'خطأ تكتيكي',
          subTheme: params.blunderSubTheme,
          subThemeLabelAr: 'قطعة معلقة',
          positionStateBefore: 'equal',
          positionStateLabelAr: 'متعادل',
          isTimeTrouble: false,
          isFastError: false,
          timeRemainingSec: null,
          timeSpentSec: null,
          pieceInvolved: moves[idx].pieceInvolved,
          pieceLabelAr: 'حصان',
          moveKind: 'quiet',
          moveKindLabelAr: 'هادئة',
          explanationAr: 'خطأ',
          isHeuristic: false,
        },
      };
    }
  }
  return {
    gameId: params.gameId,
    platform: 'lichess',
    timeClass: 'rapid',
    username: params.username ?? 'HeroPlayer',
    userColor: params.userColor,
    opponentName: 'Rival',
    userRating: 1600,
    opponentRating: 1600,
    result: params.result,
    termination: 'normal',
    speed: 'rapid',
    createdAt: Date.now(),
    eco: params.eco,
    openingName: params.openingName,
    initialClockSeconds: 600,
    incrementSeconds: 0,
    pgn: '',
    hasLichessEvals: false,
    evalSource: 'Stockfish WASM',
    userAccuracy: params.userAccuracy ?? 84,
    opponentAccuracy: 80,
    userAcpl: 25,
    opponentAcpl: 32,
    openingAccuracy15: 90,
    firstOutOfBookMove: null,
    reachedPlus2: false,
    convertedPlus2: false,
    hadEndgame: false,
    lostEndgame: false,
    inaccuracies: 0,
    mistakes: 0,
    blunders: params.blunderSubTheme ? 1 : 0,
    moves,
  };
}

describe('playerCoachProfile.ts & Personal Memory + Cross-Game Anti-Repetition', () => {
  it('aggregates White and Black stats separately, ignores neutral PGNs, and finds top tactical weakness', () => {
    const games: AnalyzedGame[] = [];

    // 9 Sicilian Najdorf games as Black: 6 wins, 1 draw, 2 losses (67% win rate)
    const najdorfLine = ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'];
    for (let i = 0; i < 9; i++) {
      games.push(
        makeMockGame({
          gameId: `lich_sic_${i}`,
          userColor: 'black',
          result: i < 6 ? 'win' : i === 6 ? 'draw' : 'loss',
          sans: najdorfLine,
          eco: 'B90',
          openingName: 'Sicilian Defense: Najdorf Variation',
          blunderSubTheme: i < 4 ? 'hanging_piece' : i === 4 ? 'fork' : undefined,
        })
      );
    }

    // 6 Caro-Kann games as Black: 2 wins, 4 losses (33% win rate — struggling)
    const caroLine = ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5'];
    for (let i = 0; i < 6; i++) {
      games.push(
        makeMockGame({
          gameId: `lich_caro_${i}`,
          userColor: 'black',
          result: i < 2 ? 'win' : 'loss',
          sans: caroLine,
          eco: 'B18',
          openingName: 'Caro-Kann Defense: Classical Variation',
        })
      );
    }

    // 1 rare French Defense game as Black (count = 1 out of 16 Black games!)
    games.push(
      makeMockGame({
        gameId: 'lich_french_0',
        userColor: 'black',
        result: 'win',
        sans: ['e4', 'e6', 'd4', 'd5'],
        eco: 'C00',
        openingName: 'French Defense',
      })
    );

    // 3 White games (< 8 sample threshold) + 1 neutral anonymous PGN (must be excluded)
    for (let i = 0; i < 3; i++) {
      games.push(
        makeMockGame({
          gameId: `lich_white_${i}`,
          userColor: 'white',
          result: 'win',
          sans: ['d4', 'd5', 'c4', 'e6'],
          eco: 'D30',
          openingName: "Queen's Gambit Declined",
        })
      );
    }
    games.push(
      makeMockGame({
        gameId: 'pgn_anon_99',
        userColor: 'black',
        username: 'Black',
        result: 'loss',
        sans: ['e4', 'e5'],
        eco: 'C20',
        openingName: 'Open Game',
      })
    );

    const profile = buildPlayerCoachProfile(games, [], ['HeroPlayer']);
    assert.equal(profile.totalGamesByColor.b, 16);
    assert.equal(profile.totalGamesByColor.w, 3);
    assert.equal(profile.byColor.b.byFamily.sicilian_defense.count, 9);
    assert.equal(profile.byColor.b.byFamily.sicilian_defense.winRate, 67);
    assert.equal(profile.byColor.b.byVariation.sicilian_najdorf.count, 9);
    assert.equal(profile.byColor.b.byFamily.caro_kann_defense.count, 6);
    assert.equal(profile.byColor.b.byFamily.caro_kann_defense.winRate, 33);
    assert.equal(profile.byColor.b.byFamily.french_defense.count, 1);
    assert.ok(profile.topWeakness);
    assert.equal(profile.topWeakness.motif, 'hanging_piece');
    assert.equal(profile.topWeakness.count, 4);

    // Guard: White has < 8 games -> NO personal memory callout
    const qgdMoves = buildMoves(['d4', 'd5', 'c4', 'e6'], 'white');
    const smallSample = evaluateMoveCoach({
      move: qgdMoves[2],
      userColor: 'w',
      evalPerspectiveColor: 'white',
      language: 'en',
      gameId: 'lich_white_0',
      gameMoves: qgdMoves,
      playerProfile: profile,
    });
    assert.equal(smallSample.personalMemory, undefined);

    // Guard: Neutral uploaded PGN (userColor === null) -> NO personal memory callout
    const neutralRes = evaluateMoveCoach({
      move: games[0].moves[9],
      userColor: null,
      evalPerspectiveColor: 'black',
      language: 'en',
      gameId: 'pgn_neutral_1',
      gameMoves: games[0].moves,
      playerProfile: profile,
    });
    assert.equal(neutralRes.personalMemory, undefined);

    // A. Signature Opening Strong (Sicilian Najdorf: 9 games, 67% win rate)
    const sigAr = evaluateMoveCoach({
      move: games[0].moves[9],
      userColor: 'b',
      evalPerspectiveColor: 'black',
      language: 'ar',
      gameId: 'lich_sic_0',
      gameMoves: games[0].moves,
      playerProfile: profile,
    });
    assert.ok(sigAr.personalMemory);
    assert.equal(sigAr.personalMemory.kind, 'signature_opening_strong');
    assert.equal(sigAr.personalMemory.count, 9);
    assert.equal(sigAr.personalMemory.winRate, 67);
    assert.match(sigAr.personalMemory.text, /9/);
    assert.match(sigAr.personalMemory.text, /67%/);

    const sigEn = evaluateMoveCoach({
      move: games[0].moves[9],
      userColor: 'b',
      evalPerspectiveColor: 'black',
      language: 'en',
      gameId: 'lich_sic_0',
      gameMoves: games[0].moves,
      playerProfile: profile,
    });
    assert.ok(sigEn.personalMemory);
    assert.equal(sigEn.personalMemory.kind, 'signature_opening_strong');
    assert.equal(ARABIC_RE.test(sigEn.personalMemory.text), false);
    assert.equal(ARABIC_RE.test(sigEn.explanation), false);

    // A. Signature Opening Struggling (Caro-Kann: 6 games, 33% win rate)
    const caroGame = games[9];
    const strugglingEn = evaluateMoveCoach({
      move: caroGame.moves[1], // 1... c6
      userColor: 'b',
      evalPerspectiveColor: 'black',
      language: 'en',
      gameId: caroGame.gameId,
      gameMoves: caroGame.moves,
      playerProfile: profile,
    });
    assert.ok(strugglingEn.personalMemory);
    assert.equal(strugglingEn.personalMemory.kind, 'signature_opening_struggling');
    assert.equal(strugglingEn.personalMemory.winRate, 33);

    // B. Rare / Fresh Experiment (French Defense: 1 game out of 16 Black games)
    const frenchGame = games[15];
    const rareAr = evaluateMoveCoach({
      move: frenchGame.moves[1], // 1... e6
      userColor: 'b',
      evalPerspectiveColor: 'black',
      language: 'ar',
      gameId: frenchGame.gameId,
      gameMoves: frenchGame.moves,
      playerProfile: profile,
    });
    assert.ok(rareAr.personalMemory);
    assert.equal(rareAr.personalMemory.kind, 'rare_experiment');

    const rareEn = evaluateMoveCoach({
      move: frenchGame.moves[1],
      userColor: 'b',
      evalPerspectiveColor: 'black',
      language: 'en',
      gameId: frenchGame.gameId,
      gameMoves: frenchGame.moves,
      playerProfile: profile,
    });
    assert.ok(rareEn.personalMemory);
    assert.equal(rareEn.personalMemory.kind, 'rare_experiment');
    assert.equal(ARABIC_RE.test(rareEn.personalMemory.text), false);

    // C. Opponent's Familiar Territory (White plays 3.d4 in Open Sicilian faced 9 times as Black)
    const oppFamiliarEn = evaluateMoveCoach({
      move: games[0].moves[4], // 3. d4 (Open Sicilian — White's move, user is Black)
      userColor: 'b',
      evalPerspectiveColor: 'black',
      language: 'en',
      gameId: games[0].gameId,
      gameMoves: games[0].moves,
      playerProfile: profile,
    });
    assert.ok(oppFamiliarEn.personalMemory);
    assert.equal(oppFamiliarEn.personalMemory.kind, 'opponent_familiar');
    assert.equal(oppFamiliarEn.personalMemory.count, 9);
    assert.equal(ARABIC_RE.test(oppFamiliarEn.personalMemory.text), false);
  });

  it('rotates phrasings across different gameIds while staying 100% deterministic inside the same game', () => {
    const sicMoves = buildMoves(['e4', 'c5'], 'black');
    const c5Move = sicMoves[1];

    // Inside the SAME game: always identical
    const pass1 = evaluateMoveCoach({
      move: c5Move,
      userColor: 'b',
      evalPerspectiveColor: 'black',
      language: 'ar',
      moveHistorySan: ['e4', 'c5'],
      gameMoves: sicMoves,
      gameId: 'game_alpha_1',
    });
    const pass2 = evaluateMoveCoach({
      move: c5Move,
      userColor: 'b',
      evalPerspectiveColor: 'black',
      language: 'ar',
      moveHistorySan: ['e4', 'c5'],
      gameMoves: sicMoves,
      gameId: 'game_alpha_1',
    });
    assert.equal(pass1.explanation, pass2.explanation);

    // Across different games: produces multiple distinct natural phrasings
    const distinctAr = new Set<string>();
    const distinctEn = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const gid = `game_sicilian_distinct_${i}`;
      distinctAr.add(
        evaluateMoveCoach({
          move: c5Move,
          userColor: 'b',
          evalPerspectiveColor: 'black',
          language: 'ar',
          moveHistorySan: ['e4', 'c5'],
          gameMoves: sicMoves,
          gameId: gid,
        }).explanation
      );
      const resEn = evaluateMoveCoach({
        move: c5Move,
        userColor: 'b',
        evalPerspectiveColor: 'black',
        language: 'en',
        moveHistorySan: ['e4', 'c5'],
        gameMoves: sicMoves,
        gameId: gid,
      });
      assert.equal(ARABIC_RE.test(resEn.explanation), false);
      distinctEn.add(resEn.explanation);
    }
    assert.ok(distinctAr.size >= 3, `Expected >= 3 distinct AR phrasings, got ${distinctAr.size}`);
    assert.ok(distinctEn.size >= 3, `Expected >= 3 distinct EN phrasings, got ${distinctEn.size}`);

    // Verify hash stability
    assert.equal(hashCoachSeed('g1', 2, 'c5'), hashCoachSeed('g1', 2, 'c5'));
  });

  it('triggers Recurring Habit Alert at most ONCE per game on the first matching Mistake/Blunder', () => {
    const games: AnalyzedGame[] = [];
    for (let i = 0; i < 10; i++) {
      games.push(
        makeMockGame({
          gameId: `w_game_${i}`,
          userColor: 'white',
          result: 'loss',
          sans: ['e4', 'e5', 'Nf3', 'Nc6'],
          eco: 'C44',
          openingName: 'Open Game',
          blunderSubTheme: i < 5 ? 'hanging_piece' : undefined,
        })
      );
    }
    const profile = buildPlayerCoachProfile(games, [], ['HeroPlayer']);
    assert.equal(profile.topWeakness?.motif, 'hanging_piece');

    // Construct a game with TWO hanging-piece blunders by White (ply 11 and ply 13)
    const testMoves = buildMoves(
      ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Qg4', 'Nc6', 'Qh4'],
      'white',
      {
        11: {
          classification: 'Blunder',
          isTheory: false,
          cpLoss: 850,
          cpBefore: 30,
          cpAfter: -820,
          bestMoveUci: 'f1e2',
          bestMoveSan: 'Be2',
          mistakeAnnotation: {
            category: 'blundered_tactic',
            categoryLabelAr: 'خطأ تكتيكي',
            subTheme: 'hanging_piece',
            subThemeLabelAr: 'قطعة معلقة',
            positionStateBefore: 'equal',
            positionStateLabelAr: 'متعادل',
            isTimeTrouble: false,
            isFastError: false,
            timeRemainingSec: null,
            timeSpentSec: null,
            pieceInvolved: 'q',
            pieceLabelAr: 'وزير',
            moveKind: 'quiet',
            moveKindLabelAr: 'هادئة',
            explanationAr: '',
            isHeuristic: false,
          },
        },
        13: {
          classification: 'Blunder',
          isTheory: false,
          cpLoss: 500,
          cpBefore: -300,
          cpAfter: -800,
          mistakeAnnotation: {
            category: 'blundered_tactic',
            categoryLabelAr: 'خطأ تكتيكي',
            subTheme: 'hanging_piece',
            subThemeLabelAr: 'قطعة معلقة',
            positionStateBefore: 'losing',
            positionStateLabelAr: 'خاسر',
            isTimeTrouble: false,
            isFastError: false,
            timeRemainingSec: null,
            timeSpentSec: null,
            pieceInvolved: 'q',
            pieceLabelAr: 'وزير',
            moveKind: 'quiet',
            moveKindLabelAr: 'هادئة',
            explanationAr: '',
            isHeuristic: false,
          },
        },
      }
    );

    const firstPly = findFirstRecurringWeaknessPly(testMoves, 'w', 'hanging_piece');
    assert.equal(firstPly, 11);

    // Ply 11 (FIRST hanging-piece blunder) -> triggers Recurring Habit Alert
    const firstAlertAr = evaluateMoveCoach({
      move: testMoves[10],
      userColor: 'w',
      evalPerspectiveColor: 'white',
      language: 'ar',
      gameId: 'habit_test_game',
      gameMoves: testMoves,
      replyPvUci: ['f6g4'],
      playerProfile: profile,
      firstRecurringWeaknessPly: firstPly,
    });
    assert.ok(firstAlertAr.personalMemory);
    assert.equal(firstAlertAr.personalMemory.kind, 'recurring_habit');
    assert.match(firstAlertAr.personalMemory.text, /القطع المعلّقة/);

    const firstAlertEn = evaluateMoveCoach({
      move: testMoves[10],
      userColor: 'w',
      evalPerspectiveColor: 'white',
      language: 'en',
      gameId: 'habit_test_game',
      gameMoves: testMoves,
      replyPvUci: ['f6g4'],
      playerProfile: profile,
      firstRecurringWeaknessPly: firstPly,
    });
    assert.ok(firstAlertEn.personalMemory);
    assert.equal(firstAlertEn.personalMemory.kind, 'recurring_habit');
    assert.match(firstAlertEn.personalMemory.text, /Hanging Pieces/i);
    assert.equal(ARABIC_RE.test(firstAlertEn.personalMemory.text), false);

    // Ply 13 (SECOND hanging-piece blunder in same game) -> MUST NOT trigger again!
    const secondBlunder = evaluateMoveCoach({
      move: testMoves[12],
      userColor: 'w',
      evalPerspectiveColor: 'white',
      language: 'en',
      gameId: 'habit_test_game',
      gameMoves: testMoves,
      playerProfile: profile,
      firstRecurringWeaknessPly: firstPly,
    });
    assert.equal(secondBlunder.personalMemory, undefined);
  });
});
