import React, { useState } from 'react';
import { Download, RefreshCw, X } from 'lucide-react';
import { AvailableAppUpdate, downloadAndInstallUpdate } from '../services/appUpdater';

interface AppUpdateModalProps {
  update: AvailableAppUpdate | null;
  onDismiss: () => void;
}

export const AppUpdateModal: React.FC<AppUpdateModalProps> = ({
  update,
  onDismiss,
}) => {
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!update) {
    return null;
  }

  const handleInstall = async () => {
    if (downloading) {
      return;
    }
    setDownloading(true);
    setProgress(0);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const result = await downloadAndInstallUpdate(update, (pct) => {
        setProgress(pct);
      });
      if (result.permissionRequired) {
        setStatusMessage(
          'يرجى تفعيل خيار "السماح من هذا المصدر" في الإعدادات ثم الضغط على "تحديث الآن" مرة أخرى.'
        );
      }
    } catch {
      setErrorMessage('تعذّر تحميل التحديث حالياً. تأكد من اتصالك بالإنترنت وحاول مجدداً.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-update-modal-title"
    >
      <div className="bg-[var(--cm-surface)] border border-[var(--cm-border)] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="p-4 border-b border-[var(--cm-border)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--cm-accent)]/15 text-[var(--cm-accent)] flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="app-update-modal-title"
                className="font-bold text-sm text-[var(--cm-text)]"
              >
                يوجد تحديث جديد لـ ChessMind
              </h3>
              <p className="text-xs text-[var(--cm-text-muted)] font-mono">
                الإصدار الجديد: v{update.versionName}
              </p>
            </div>
          </div>

          {!downloading && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="إغلاق نافذة التحديث"
              className="p-1.5 rounded-lg hover:bg-[var(--cm-surface-hover)] text-[var(--cm-text-muted)] cm-press"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-4 space-y-4">
          <p className="text-xs text-[var(--cm-text-muted)] leading-relaxed">
            يتوفر إصدار أحدث من التطبيق يتضمن تحسينات في الأداء والاستقرار. سيتم تثبيت التحديث مباشرة دون حذف مبارياتك المحفوظة.
          </p>

          {downloading && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--cm-text-muted)] flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  جاري تحميل التحديث...
                </span>
                <span className="font-mono font-bold text-[var(--cm-accent)]">
                  {progress}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[var(--cm-surface-alt)] overflow-hidden">
                <div
                  className="h-full bg-[var(--cm-accent)] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {statusMessage && (
            <div className="p-2.5 rounded-lg bg-[var(--cm-accent)]/10 border border-[var(--cm-accent)]/30 text-xs text-[var(--cm-text)] leading-relaxed">
              {statusMessage}
            </div>
          )}

          {errorMessage && (
            <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400 leading-relaxed">
              {errorMessage}
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={downloading}
              onClick={handleInstall}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] hover:bg-[var(--cm-accent-hover)] disabled:opacity-60 font-bold text-xs flex items-center justify-center gap-2 cm-press"
            >
              <Download className="w-4 h-4" />
              {downloading ? `جاري التحميل (${progress}%)` : 'تحديث الآن'}
            </button>

            <button
              type="button"
              disabled={downloading}
              onClick={onDismiss}
              className="py-2.5 px-4 rounded-xl border border-[var(--cm-border)] hover:bg-[var(--cm-surface-hover)] disabled:opacity-50 font-semibold text-xs text-[var(--cm-text-muted)] cm-press"
            >
              لاحقاً
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
