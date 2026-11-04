/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Download, Share2, PlusSquare, X, Smartphone, CheckCircle } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'button' | 'banner' | 'compact';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'button',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);
  const [installedSuccess, setInstalledSuccess] = useState(false);

  // If already installed and running standalone, do not show install prompt
  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const success = await install();
      if (success) {
        setInstalledSuccess(true);
        setTimeout(() => setInstalledSuccess(false), 4000);
      }
    } else if (isIOS) {
      setShowIOSModal(true);
    } else {
      // Fallback for browsers that don't support beforeinstallprompt yet
      setShowIOSModal(true);
    }
  };

  if (installedSuccess) {
    return (
      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-300">
        <CheckCircle className="w-4 h-4 text-emerald-600" />
        <span>ස්ථාපනය සාර්ථකයි! (Installed)</span>
      </div>
    );
  }

  if (variant === 'banner') {
    return (
      <>
        <div className={`p-4 rounded-2xl bg-gradient-to-r from-amber-900 via-amber-800 to-amber-950 text-white shadow-md border border-amber-600/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${className}`}>
          <div className="flex items-center gap-3.5">
            <img
              src="/android/launchericon-96x96.png"
              alt="App Icon"
              className="w-12 h-12 rounded-xl shadow-md border border-amber-400/40 shrink-0 object-cover"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm sm:text-base text-amber-100">
                  ඇප් එක දුරකථනයට ස්ථාපනය කරන්න (Install App)
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-400 text-amber-950">
                  PWA
                </span>
              </div>
              <p className="text-xs text-amber-200/80 leading-relaxed mt-0.5">
                Android හෝ iPhone/iPad තිරයට එක් කරගෙන ඕනෑම වෙලාවක නොමිලේ කේන්දර බලන්න.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleInstallClick}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-amber-950 font-extrabold text-xs sm:text-sm shadow-md transition cursor-pointer shrink-0 active:scale-95"
          >
            <Download className="w-4 h-4" />
            <span>ස්ථාපනය කරන්න (Install)</span>
          </button>
        </div>

        {/* Modal Guide */}
        {showIOSModal && (
          <IOSInstallModal onClose={() => setShowIOSModal(false)} isIOS={isIOS} />
        )}
      </>
    );
  }

  if (variant === 'compact') {
    return (
      <>
        <button
          type="button"
          onClick={handleInstallClick}
          title="Install Sinhala Horoscope App"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300/80 text-xs font-bold transition shadow-2xs cursor-pointer active:scale-95 ${className}`}
        >
          <img src="/android/launchericon-48x48.png" alt="Icon" className="w-4 h-4 rounded-sm" />
          <span>App ස්ථාපනය</span>
        </button>

        {showIOSModal && (
          <IOSInstallModal onClose={() => setShowIOSModal(false)} isIOS={isIOS} />
        )}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-amber-950 font-extrabold text-xs sm:text-sm shadow-xs border border-amber-400/50 transition cursor-pointer active:scale-95 ${className}`}
      >
        <img src="/android/launchericon-48x48.png" alt="App Icon" className="w-4 h-4 rounded-md shadow-2xs" />
        <span>ඇප් එක ස්ථාපනය (Install App)</span>
      </button>

      {showIOSModal && (
        <IOSInstallModal onClose={() => setShowIOSModal(false)} isIOS={isIOS} />
      )}
    </>
  );
};

interface IOSInstallModalProps {
  onClose: () => void;
  isIOS: boolean;
}

const IOSInstallModal: React.FC<IOSInstallModalProps> = ({ onClose, isIOS }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-2xl bg-[#fdfaf5] border-2 border-amber-800/30 p-5 sm:p-6 shadow-2xl relative text-stone-900">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 transition cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <img
            src="/android/launchericon-96x96.png"
            alt="App Icon"
            className="w-12 h-12 rounded-xl shadow-md border border-amber-300"
          />
          <div>
            <h3 className="text-base sm:text-lg font-bold text-amber-950">
              සිංහල කේන්දරය (Sinhala Horoscope App)
            </h3>
            <span className="text-xs text-amber-800 font-semibold">
              {isIOS ? 'iPhone / iPad හි ස්ථාපනය කිරීම' : 'දුරකථනයට ස්ථාපනය කිරීම'}
            </span>
          </div>
        </div>

        <div className="space-y-3.5 text-xs sm:text-sm text-stone-700 bg-amber-50/80 p-4 rounded-xl border border-amber-200/80">
          {isIOS ? (
            <>
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-amber-900 text-amber-100 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  1
                </span>
                <p>
                  Safari බ්‍රවුසරයේ පහළ ඇති <strong>Share</strong> බොත්තම (<Share2 className="w-3.5 h-3.5 inline text-amber-800" />) ඔබන්න.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-amber-900 text-amber-100 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  2
                </span>
                <p>
                  මෙනුවේ පහළට ගොස් <strong>"Add to Home Screen"</strong> (<PlusSquare className="w-3.5 h-3.5 inline text-amber-800" /> මුල් තිරයට එක් කරන්න) තෝරන්න.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-amber-900 text-amber-100 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  3
                </span>
                <p>
                  ඉහළ දකුණු කෙළවරේ ඇති <strong>"Add"</strong> බොත්තම ඔබන්න. දැන් ඇප් එක ඔබගේ මුල් තිරයේ දිස්වේ!
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-amber-900 text-amber-100 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  1
                </span>
                <p>
                  බ්‍රවුසරයේ ඉහළ දකුණු කෙළවරේ ඇති තිත් 3 (<Smartphone className="w-3.5 h-3.5 inline text-amber-800" /> මෙනුව) ඔබන්න.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-amber-900 text-amber-100 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  2
                </span>
                <p>
                  <strong>"Install app"</strong> හෝ <strong>"Add to Home screen"</strong> තෝරන්න.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-amber-900 text-amber-100 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  3
                </span>
                <p>
                  තහවුරු කිරීම සඳහා <strong>"Install"</strong> ඔබන්න. දැන් කිසිදු බාධාවකින් තොරව සම්පූර්ණ තිරයෙන් ඇප් එක භාවිතා කළ හැක.
                </p>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full py-2.5 px-4 rounded-xl bg-amber-900 hover:bg-amber-800 text-amber-100 font-bold text-xs sm:text-sm shadow-sm transition cursor-pointer"
        >
          තේරුම් ගත්තා (Got it)
        </button>
      </div>
    </div>
  );
};
