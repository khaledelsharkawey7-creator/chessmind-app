import React, { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';
import { AppLanguage } from '../types/chess';

interface ShortcutsHelpModalProps {
  isOpen: boolean;
  language: AppLanguage;
  onClose: () => void;
}

interface ShortcutRow {
  keys: string[];
  labelAr: string;
  labelEn: string;
}

const GLOBAL_SHORTCUTS: readonly ShortcutRow[] = [
  { keys: ['Ctrl', 'K'], labelAr: 'فتح شريط الأوامر والبحث السريع', labelEn: 'Open Quick Command Palette' },
  { keys: ['?'], labelAr: 'إظهار دليل اختصارات لوحة المفاتيح', labelEn: 'Toggle Keyboard Shortcuts Guide' },
  { keys: ['1', '–', '8'], labelAr: 'التبديل السريع بين الأقسام الرئيسية', labelEn: 'Switch between main tabs' },
  { keys: ['Esc'], labelAr: 'إغلاق النوافذ أو العودة خطوة للخلف', labelEn: 'Close dialogs or step back' },
];

const ANALYSIS_SHORTCUTS: readonly ShortcutRow[] = [
  { keys: ['←', '→'], labelAr: 'التنقّل للنقلة التالية / السابقة', labelEn: 'Step forward / backward through moves' },
  { keys: ['Home', 'End'], labelAr: 'الانتقال لبداية أو نهاية المباراة', labelEn: 'Jump to start or end of game' },
  { keys: ['F'], labelAr: 'قلب اتجاه الرقعة (في التحليل)', labelEn: 'Flip board orientation (in Analysis)' },
];

export const ShortcutsHelpModal: React.FC<ShortcutsHelpModalProps> = ({
  isOpen,
  language,
  onClose,
}) => {
  const isAr = language === 'ar';

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const renderGroup = (title: string, rows: readonly ShortcutRow[]) => (
    <div className="space-y-1.5">
      <h3 className="text-[11px] font-bold uppercase tracking-wide text-[var(--cm-text-muted)]">
        {title}
      </h3>
      <div className="divide-y divide-[var(--cm-border)] rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/35 overflow-hidden">
        {rows.map((row) => (
          <div
            key={row.labelEn}
            className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
          >
            <span className="text-[var(--cm-text)] font-medium">
              {isAr ? row.labelAr : row.labelEn}
            </span>
            <div dir="ltr" className="inline-flex items-center gap-1 shrink-0">
              {row.keys.map((k, idx) =>
                k === '–' ? (
                  <span key={`${k}-${idx}`} className="text-[var(--cm-text-muted)] text-[11px]">
                    –
                  </span>
                ) : (
                  <kbd
                    key={`${k}-${idx}`}
                    className="px-1.5 py-0.5 rounded border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] font-mono text-[10px] font-bold text-[var(--cm-text)] shadow-2xs"
                  >
                    {k}
                  </kbd>
                )
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'دليل اختصارات لوحة المفاتيح' : 'Keyboard Shortcuts Guide'}
      data-testid="shortcuts-help-modal"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] shadow-xl overflow-hidden cm-panel-slide">
        <div className="px-4 py-3 border-b border-[var(--cm-border)] bg-[var(--cm-surface-alt)]/55 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[var(--cm-text)]">
              {isAr ? 'اختصارات لوحة المفاتيح' : 'Keyboard Shortcuts'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="p-1 rounded-md text-[var(--cm-text-muted)] hover:text-[var(--cm-text)] hover:bg-[var(--cm-surface)] transition-colors cm-press"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {renderGroup(isAr ? 'اختصارات عامة' : 'Global', GLOBAL_SHORTCUTS)}
          {renderGroup(
            isAr ? 'التحليل والرقعة' : 'Game Analysis & Board',
            ANALYSIS_SHORTCUTS
          )}
        </div>
      </div>
    </div>
  );
};
