import React, { useEffect, useState } from 'react';
import { Download, Monitor, Smartphone, X } from 'lucide-react';
import { UILanguage } from '../types/studio';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const InstallAppModal: React.FC<{
  language: UILanguage;
  isOpen: boolean;
  onClose: () => void;
}> = ({ language, isOpen, onClose }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      // Native browser prompt intercepted — close manual modal if open
      onClose();
    };

    const installedHandler = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      onClose();
    };

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', installedHandler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, [onClose]);

  if (!isOpen || isStandalone) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
        onClose();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative space-y-5 border border-slate-200">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3.5">
          <img
            src="./pwa-192x192.png"
            alt="AlluraVentures Global App Icon"
            className="w-14 h-14 rounded-2xl border-2 border-[#C4A462]/75 shadow-sm shrink-0 object-cover bg-[#FCFBF7]"
          />
          <div>
            <h2 className="text-base font-bold text-[#0B182E]">
              {language === 'bn' ? 'অলুরা স্টুডিও অ্যাপ ইনস্টল করুন' : 'Install AlluraVentures Global App'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {language === 'bn'
                ? 'মোবাইল বা পিসিতে নেটিভ অ্যাপের মতো এক ক্লিকে ইনস্টল করুন।'
                : 'Install as a native desktop or mobile app for instant offline access.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800">
              <Monitor className="w-4 h-4 text-blue-700" />
              <span>{language === 'bn' ? 'পিসি (Windows / Mac)' : 'Desktop (PC / Mac)'}</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {language === 'bn'
                ? 'ব্রাউজারের ইনস্টল আইকন বা নিচের বাটনে ক্লিক করে টাস্কবারে পিন করুন।'
                : 'Click Install below or use browser menu to pin to taskbar.'}
            </p>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800">
              <Smartphone className="w-4 h-4 text-emerald-700" />
              <span>{language === 'bn' ? 'মোবাইল (Android / iOS)' : 'Mobile (Android / iOS)'}</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {language === 'bn'
                ? 'হোম স্ক্রিনে যুক্ত করে নেটিভ অ্যাপের মতো ব্যবহার করুন।'
                : 'Add to Home Screen for instant full-screen experience.'}
            </p>
          </div>
        </div>

        {isIOS ? (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
            <div className="font-semibold">iPhone / iPad Instructions:</div>
            <p className="text-[11px] leading-relaxed">
              1. Tap the <strong>Share</strong> button in Safari.<br />
              2. Select <strong>Add to Home Screen</strong>.
            </p>
          </div>
        ) : deferredPrompt ? (
          <button
            type="button"
            onClick={handleInstallClick}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-xs font-bold text-white bg-blue-700 rounded-xl hover:bg-blue-800 shadow-md"
          >
            <Download className="w-4 h-4" />
            {language === 'bn' ? 'এখনই ইনস্টল করুন (Install App)' : 'Install App Now'}
          </button>
        ) : (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 text-center">
            {language === 'bn'
              ? 'আপনার ব্রাউজারের মেনু (⋮ বা ⋯) থেকে "Install App" বা "Add to Home screen" সিলেক্ট করুন।'
              : 'Open your browser menu (⋮ or ⋯) and select "Install App" or "Add to Home screen".'}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2 text-xs font-medium text-slate-600 hover:text-slate-900 text-center"
        >
          {language === 'bn' ? 'পরে করবেন (Close)' : 'Close'}
        </button>
      </div>
    </div>
  );
};
