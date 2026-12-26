import React from 'react';
import { Chess } from 'chess.js';
import { ArrowUpRight } from 'lucide-react';
import { ComprehensiveAnalytics, DistributionBucket } from '../../utils/analyticsEngine';
import { AnalyzedGame, AppLanguage, PlayerColor } from '../../types/chess';
import { OpeningColorFilter } from '../../utils/phase2Helpers';

export interface CommonAnalyticsProps {
  analytics: ComprehensiveAnalytics;
  language?: AppLanguage;
  onOpenGamesDrawer: (title: string, gameIds: string[]) => void;
  onOpenGameAtPly: (gameId: string, ply: number) => void;
}

export interface OpeningsAnalyticsProps extends CommonAnalyticsProps {
  games?: AnalyzedGame[];
  onOpenFetchPanel?: () => void;
  initialSearchQuery?: string;
  initialExactFamilyName?: string;
  initialColorFilter?: OpeningColorFilter;
  filterRequestNonce?: number;
}

export interface MistakesAnalyticsProps extends CommonAnalyticsProps {
  games?: AnalyzedGame[];
  isBatchAnalyzing?: boolean;
}

export interface MistakeBoardItem {
  id: string;
  gameId: string;
  opponentName: string;
  moveNumber: number;
  ply: number;
  userColor: PlayerColor;
  classification: 'Mistake' | 'Blunder';
  fenBefore: string;
  fenAfter: string;
  playedMoveSan: string;
  playedMoveUci: string;
  bestMoveSan: string;
  bestMoveUci: string;
  opponentReplyUci: string;
  cpBefore: number;
  cpAfter: number;
  winDrop: number;
  explanationAr: string;
  explanationEn: string;
  eco: string;
}

export const DEFAULT_MISTAKE_FEN = new Chess().fen();

export const DistributionCard: React.FC<{
  title: string;
  subtitle?: string;
  buckets: DistributionBucket[];
  language?: AppLanguage;
  onSelectBucket: (b: DistributionBucket) => void;
}> = ({ title, subtitle, buckets, language = 'ar', onSelectBucket }) => {
  const isAr = language === 'ar';
  return (
    <div className="p-4 rounded-lg border border-[var(--cm-border)] bg-[var(--cm-card-elevated)] shadow-xs space-y-3">
      <div>
        <h3 className="text-sm font-bold">{title}</h3>
        {subtitle && (
          <p className="text-[11px] text-[var(--cm-text-muted)] mt-0.5">
            {subtitle}
          </p>
        )}
      </div>
      <div className="space-y-2.5">
        {buckets.map((b) => (
          <div key={b.key} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">{isAr ? b.labelAr : b.labelEn}</span>
              <button
                type="button"
                onClick={() => onSelectBucket(b)}
                className="font-mono font-bold text-[var(--cm-text)] hover:text-[var(--accent)] hover:underline inline-flex items-center gap-1 tabular-nums"
                title={
                  isAr
                    ? 'اضغط لعرض المباريات المنتجة لهذا الرقم'
                    : 'Click to view the games behind this metric'
                }
              >
                <span>
                  {b.count} ({b.percentage}%)
                </span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
            <div className="w-full h-2 rounded-sm bg-[var(--cm-surface-alt)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-200"
                style={{ width: `${Math.min(100, b.percentage)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
