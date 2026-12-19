import React, { useEffect, useMemo, useState } from 'react';
import { GitBranch, Layers } from 'lucide-react';
import { AppLanguage } from '../types/chess';
import { BilingualText } from '../utils/openingKnowledge';
import { subscribeLichessOpeningsDb } from '../utils/lichessOpeningsDb';
import {
  analyzeOpeningAndBoardShape,
  BoardShapeBadgeCategory,
} from '../utils/openingShapeAnalyzer';

export interface OpeningPositionShapeCardProps {
  courseId: string;
  courseTitle: BilingualText;
  courseEco?: string;
  courseCanonicalId?: string;
  fenHistory: readonly string[];
  sanHistory: readonly string[];
  currentFen: string;
  isWhatIfMode: boolean;
  language: AppLanguage;
}

const CHESS_BIDI_TOKEN_RE =
  /\b(?:\d+\.{1,3}\s*[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?|[KQRBN][a-h]?[1-8]?x?[a-h][1-8][+#]?|[a-h]x[a-h][1-8][+#]?|O-O-O|O-O|[a-h][1-8](?:\/[a-h][1-8])?|[a-h][1-8]\+[a-h][1-8]|[A-E]\d{2}(?:[–-][A-E]\d{2})?)\b/g;

function isolateChessTokens(text: string, isAr: boolean): string {
  if (!isAr || !text) return text;
  return text.replace(CHESS_BIDI_TOKEN_RE, (m) => `\u2066${m}\u2069`);
}

function getBadgeStyle(
  category: BoardShapeBadgeCategory,
  badgeId: string
): string {
  if (category === 'center') {
    return 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]';
  }
  if (
    badgeId === 'opposite_castling' ||
    badgeId.startsWith('lost_castling_')
  ) {
    return 'bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)] border-[var(--sem-warn-border)]/45';
  }
  if (category === 'pawns') {
    return 'bg-[var(--cm-surface-alt)] text-[var(--cm-text)] border-[var(--cm-border-strong)]';
  }
  return 'bg-[var(--cm-surface-alt)] text-[var(--cm-text-secondary)] border-[var(--cm-border)]';
}

export const OpeningPositionShapeCard: React.FC<
  OpeningPositionShapeCardProps
> = ({
  courseId,
  courseTitle,
  courseEco,
  courseCanonicalId,
  fenHistory,
  sanHistory,
  currentFen,
  isWhatIfMode,
  language,
}) => {
  const isAr = language === 'ar';
  const [lichessDbRevision, setLichessDbRevision] = useState(0);

  useEffect(() => {
    return subscribeLichessOpeningsDb(() => {
      setLichessDbRevision((rev) => rev + 1);
    });
  }, []);

  const { opening, shapeBadges } = useMemo(
    () =>
      analyzeOpeningAndBoardShape({
        courseId,
        courseTitle,
        courseEco,
        courseCanonicalId,
        fenHistory,
        sanHistory,
        currentFen,
        isWhatIfMode,
        language,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      courseId,
      courseTitle,
      courseEco,
      courseCanonicalId,
      fenHistory,
      sanHistory,
      currentFen,
      isWhatIfMode,
      language,
      lichessDbRevision,
    ]
  );

  return (
    <section
      data-testid="opening-position-shape-card"
      aria-label={
        isAr ? 'الافتتاح والشكل الحالي' : 'Current Opening & Position Shape'
      }
      className="rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 py-2.5 shadow-xs space-y-1.5"
    >
      {/* Row 1: Compact Opening Name + ECO + Transposition Badge */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <Layers className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
          <span className="text-[10px] sm:text-[11px] font-bold text-[var(--cm-text-muted)] shrink-0">
            {isAr ? 'الافتتاح والشكل الحالي:' : 'Opening & Shape:'}
          </span>
          {opening.eco && (
            <span
              dir="ltr"
              data-testid="opening-shape-eco"
              className="px-1.5 py-0.5 rounded bg-[var(--cm-surface-alt)] border border-[var(--cm-border)] font-mono text-[10px] font-bold text-[var(--cm-text-secondary)] shrink-0"
            >
              {opening.eco}
            </span>
          )}
          <span
            data-testid="opening-shape-name"
            className="text-xs font-extrabold text-[var(--cm-text)] leading-tight"
          >
            {isolateChessTokens(opening.name, isAr)}
          </span>
        </div>

        {opening.isTransposed && (
          <span
            data-testid="opening-transposed-badge"
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--sem-warn-bg)] text-[var(--sem-warn-text)] border border-[var(--sem-warn-border)]/50 text-[10px] font-extrabold shrink-0"
          >
            <GitBranch className="w-3 h-3 shrink-0" />
            <span>
              {isAr
                ? 'انتقلت إلى تفريعة/افتتاح آخر'
                : 'Transposed to another variation'}
            </span>
          </span>
        )}
      </div>

      {/* Row 2 & 3: Concise 2-Line Opening Summary */}
      <div className="space-y-0.5 text-[11px] sm:text-xs leading-snug">
        <p
          data-testid="opening-shape-idea"
          className="text-[var(--cm-text)] font-medium line-clamp-2"
        >
          {isolateChessTokens(opening.idea, isAr)}
        </p>
        <p
          data-testid="opening-shape-trumps"
          className="text-[var(--cm-text-muted)] line-clamp-2"
        >
          {isolateChessTokens(opening.trumps, isAr)}
        </p>
      </div>

      {/* Row 4: Live Board Shape Badges (2 to 4 compact chips) */}
      <div
        data-testid="opening-shape-badges"
        className="flex flex-wrap items-center gap-1.5 pt-0.5"
      >
        {shapeBadges.map((badge) => (
          <span
            key={badge.id}
            data-testid={`shape-badge-${badge.id}`}
            className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] sm:text-[11px] font-bold leading-tight ${getBadgeStyle(
              badge.category,
              badge.id
            )}`}
          >
            {isolateChessTokens(badge.label, isAr)}
          </span>
        ))}
      </div>
    </section>
  );
};
