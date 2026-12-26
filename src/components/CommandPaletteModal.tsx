import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Filter,
  Keyboard,
  Search,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { AnalyzedGame, AppLanguage } from '../types/chess';
import {
  buildQuickCommands,
  filterQuickCommands,
  QuickCommandCategory,
  QuickCommandItem,
  QuickCommandPayload,
} from '../utils/phase2Commands';
import { isolateRtlLtrTokens } from '../utils/i18nHelpers';

interface CommandPaletteModalProps {
  isOpen: boolean;
  games: readonly AnalyzedGame[];
  language: AppLanguage;
  onClose: () => void;
  onExecute: (payload: QuickCommandPayload) => void;
}

const CATEGORY_LABELS: Record<QuickCommandCategory, { ar: string; en: string }> = {
  navigate: { ar: 'التنقل', en: 'Navigate' },
  filter: { ar: 'فلاتر سريعة', en: 'Quick Filters' },
  action: { ar: 'إجراءات', en: 'Actions' },
  opening: { ar: 'الافتتاحيات', en: 'Openings' },
  opponent: { ar: 'الخصوم', en: 'Opponents' },
};

function renderCategoryIcon(category: QuickCommandCategory) {
  switch (category) {
    case 'navigate':
      return <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case 'filter':
      return <Filter className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case 'action':
      return <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case 'opening':
      return <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case 'opponent':
      return <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  games,
  language,
  onClose,
  onExecute,
}) => {
  const isAr = language === 'ar';
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const allItems = useMemo(() => buildQuickCommands(games), [games]);
  const filtered = useMemo(
    () => filterQuickCommands(allItems, query),
    [allItems, query]
  );

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setSelectedIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 10);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const activeEl = listRef.current?.querySelector<HTMLButtonElement>(
      `[data-cmd-index="${selectedIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, selectedIndex]);

  if (!isOpen) return null;

  const handleSelect = (item: QuickCommandItem | undefined) => {
    if (!item) return;
    onClose();
    onExecute(item.payload);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length === 0) return;
      setSelectedIndex((prev) => (prev + 1) % filtered.length);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length === 0) return;
      setSelectedIndex((prev) => (prev === 0 ? filtered.length - 1 : prev - 1));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSelect(filtered[selectedIndex] ?? filtered[0]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center pt-14 sm:pt-20 px-3 sm:px-4"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'شريط الأوامر السريع' : 'Quick Command Palette'}
      data-testid="command-palette-modal"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] shadow-xl overflow-hidden cm-panel-slide">
        {/* Search Input Header */}
        <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/55">
          <Search className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            data-testid="command-palette-input"
            placeholder={
              isAr
                ? 'ابحث عن قسم، افتتاحية، خصم، أو فلتر...'
                : 'Jump to a view, opening, opponent, or filter...'
            }
            className="w-full bg-transparent text-sm text-[var(--cm-text)] placeholder:text-[var(--cm-text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="p-1 rounded-md text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] hover:bg-[var(--cm-surface)] transition-colors cm-press"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          className="max-h-[60vh] overflow-y-auto p-1.5 space-y-0.5"
        >
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--cm-text-muted)]">
              {isAr
                ? 'لا توجد نتائج مطابقة لبحثك'
                : 'No matching commands found'}
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              const prevCategory = idx > 0 ? filtered[idx - 1].category : null;
              const showGroupHeader = !query.trim() && item.category !== prevCategory;
              return (
                <React.Fragment key={item.id}>
                  {showGroupHeader && (
                    <div className="px-2.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wide text-[var(--cm-text-muted)]">
                      {isAr
                        ? CATEGORY_LABELS[item.category].ar
                        : CATEGORY_LABELS[item.category].en}
                    </div>
                  )}
                  <button
                    type="button"
                    data-cmd-index={idx}
                    data-testid={`command-item-${item.id}`}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => handleSelect(item)}
                    className={`w-full px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-start transition-colors ${
                      isSelected
                        ? 'bg-[var(--accent-soft)] text-[var(--cm-text)] ring-1 ring-inset ring-[var(--accent-border)]'
                        : 'text-[var(--cm-text)] hover:bg-[var(--cm-surface-alt)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`p-1.5 rounded-md border ${
                          isSelected
                            ? 'border-[var(--accent-border)] bg-[var(--cm-surface)] text-[var(--accent)]'
                            : 'border-[var(--cm-border)] bg-[var(--cm-surface-alt)] text-[var(--cm-text-muted)]'
                        }`}
                      >
                        {renderCategoryIcon(item.category)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          {isolateRtlLtrTokens(isAr ? item.labelAr : item.labelEn, isAr)}
                        </div>
                        {(isAr ? item.subtitleAr : item.subtitleEn) && (
                          <div className="text-[11px] text-[var(--cm-text-muted)] truncate">
                            {isolateRtlLtrTokens(
                              (isAr ? item.subtitleAr : item.subtitleEn) || '',
                              isAr
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {item.shortcut && (
                      <kbd
                        dir="ltr"
                        className="px-1.5 py-0.5 rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[10px] font-mono font-bold text-[var(--cm-text-muted)] shrink-0"
                      >
                        {item.shortcut}
                      </kbd>
                    )}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-3.5 py-2 border-t border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/40 flex items-center justify-between text-[11px] text-[var(--cm-text-muted)]">
          <div className="inline-flex items-center gap-1.5">
            <Keyboard className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {isAr ? 'تنقّل بـ ↑↓ وافتح بـ Enter' : 'Navigate ↑↓ and press Enter'}
            </span>
          </div>
          <span dir="ltr" className="font-mono text-[10px]">
            Esc {isAr ? 'إغلاق' : 'to close'}
          </span>
        </div>
      </div>
    </div>
  );
};
