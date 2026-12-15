import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Download, PlusSquare, Share, X } from 'lucide-react';
import { storage } from '../../utils/storage';

const DISMISSED_KEY = 'install_banner_dismissed_at';
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;
const SHOW_DELAY_MS = 2500;

function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function isIOS(): boolean {
  const ua = window.navigator.userAgent;
  // iPadOS reports itself as a Mac; touch support gives it away.
  return /iphone|ipad|ipod/i.test(ua) || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
}

function recentlyDismissed(): boolean {
  const at = Number(storage.getString(DISMISSED_KEY));
  return !!at && Date.now() - at < SNOOZE_MS;
}

export const InstallBanner: React.FC = () => {
  const location = useLocation();
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(() => window.__silicaInstallPrompt ?? null);
  const [ready, setReady] = useState(false);
  const [hidden, setHidden] = useState(() => isStandalone() || recentlyDismissed());
  const ios = isIOS();

  useEffect(() => {
    const onPrompt = () => setPromptEvent(window.__silicaInstallPrompt ?? null);
    const onInstalled = () => {
      window.__silicaInstallPrompt = undefined;
      setHidden(true);
    };
    window.addEventListener('silica:installprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    const timer = setTimeout(() => setReady(true), SHOW_DELAY_MS);
    return () => {
      window.removeEventListener('silica:installprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      clearTimeout(timer);
    };
  }, []);

  // iOS never fires beforeinstallprompt, so it gets instructions instead of an Install button.
  const canShow = ready && !hidden && (ios || !!promptEvent) && !location.pathname.startsWith('/chat/') && !location.pathname.endsWith('/track');
  if (!canShow) return null;

  const dismiss = () => {
    storage.setString(DISMISSED_KEY, String(Date.now()));
    setHidden(true);
  };

  const install = async () => {
    if (!promptEvent) return;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    window.__silicaInstallPrompt = undefined;
    setPromptEvent(null);
    if (outcome === 'accepted') setHidden(true);
    else dismiss();
  };

  return (
    <div
      role="dialog"
      aria-label="Install the Silica app"
      className="fixed z-30 inset-x-2.5 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] lg:inset-x-auto lg:right-6 lg:bottom-6 lg:w-96 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131b2e] shadow-lg shadow-slate-900/10 dark:shadow-black/40 p-3.5"
    >
      <div className="flex items-start gap-3">
        <img src="/brand/silica-icon-192.png" alt="" className="w-11 h-11 rounded-[10px] shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-900 dark:text-white">Install Silica</p>
          {ios ? (
            <p className="text-xs leading-[18px] text-slate-500 dark:text-slate-400 mt-0.5">
              Tap <Share className="inline w-3.5 h-3.5 -mt-0.5 text-indigo-500" aria-label="Share" /> in your browser, then{' '}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Add to Home Screen <PlusSquare className="inline w-3.5 h-3.5 -mt-0.5" aria-hidden="true" />
              </span>
              .
            </p>
          ) : (
            <p className="text-xs leading-[18px] text-slate-500 dark:text-slate-400 mt-0.5">
              Add the app to your home screen for faster access to your deliveries.
            </p>
          )}
        </div>
        <button
          onClick={dismiss}
          aria-label="Dismiss"
          className="p-1 -mt-1 -mr-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {!ios && (
        <div className="flex justify-end gap-2 mt-3">
          <button
            onClick={dismiss}
            className="px-3.5 py-2 rounded text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Not now
          </button>
          <button
            onClick={install}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            Install
          </button>
        </div>
      )}
    </div>
  );
};
