import React, { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { AppLanguage } from '../types/chess';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

interface PWAInstallButtonProps {
  language: AppLanguage;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
}) => {
  const isAr = language === 'ar';
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [showInstructionsModal, setShowInstructionsModal] =
    useState<boolean>(false);

  useEffect(() => {
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
    ) {
      setIsInstalled(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else {
      setShowInstructionsModal(true);
    }
  };

  return (
    <>
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={handleInstallClick}
        className="cm-press px-2.5 py-1.5 rounded-lg bg-[var(--cm-accent)] text-[var(--cm-accent-fg)] text-xs font-semibold hover:bg-[var(--cm-accent-hover)] inline-flex items-center gap-1.5 shadow-xs shrink-0"
        title={isAr ? 'تثبيت تطبيق ChessMind على جهازك' : 'Install ChessMind PWA'}
      >
        <Download className="w-3.5 h-3.5" />
        <span>{isAr ? 'تثبيت التطبيق' : 'Install App'}</span>
      </button>

      {showInstructionsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="cm-panel-slide bg-[var(--cm-surface)] border border-[var(--cm-border-strong)] rounded-xl max-w-md w-full p-4 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm text-[var(--cm-text)]">
                <Smartphone className="w-4 h-4 text-[var(--cm-accent)]" />
                <span>
                  {isAr
                    ? 'تثبيت ChessMind كتطبيق مستقل (PWA)'
                    : 'Install ChessMind as a Standalone App'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowInstructionsModal(false)}
                className="cm-press p-1 rounded hover:bg-[var(--cm-surface-alt)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-[var(--cm-text-muted)] space-y-2 leading-relaxed">
              <p>
                {isAr
                  ? 'لتثبيت التطبيق على شاشة هاتفك الرئيسية وتشغيله بكامل الشاشة وحتى بدون إنترنت:'
                  : 'To install ChessMind on your home screen for full-screen offline use:'}
              </p>
              <ul className="list-disc list-inside space-y-1 text-[var(--cm-text)]">
                <li>
                  <strong>Android / Chrome:</strong>{' '}
                  {isAr
                    ? 'افتح قائمة المتصفح (⋮) واختر "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية".'
                    : 'Tap the browser menu (⋮) and choose "Install app" or "Add to Home screen".'}
                </li>
                <li>
                  <strong>iOS / Safari:</strong>{' '}
                  {isAr
                    ? 'اضغط زر المشاركة (Share) بالأسفل ثم اختر "إضافة إلى الشاشة الرئيسية" (Add to Home Screen).'
                    : 'Tap the Share button at the bottom and select "Add to Home Screen".'}
                </li>
                <li>
                  <strong>
                    {isAr ? 'الكمبيوتر (Chrome / Edge):' : 'Desktop (Chrome / Edge):'}
                  </strong>{' '}
                  {isAr
                    ? 'اضغط على أيقونة تثبيت التطبيق في شريط العنوان لتشغيله كنافذة مستقلة.'
                    : 'Click the install icon in the browser address bar to run ChessMind in a standalone window.'}
                </li>
              </ul>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowInstructionsModal(false)}
                className="cm-press px-3.5 py-1.5 rounded-lg bg-[var(--cm-accent)] hover:bg-[var(--cm-accent-hover)] text-[var(--cm-accent-fg)] text-xs font-semibold"
              >
                {isAr ? 'حسناً، فهمت' : 'Got it'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
