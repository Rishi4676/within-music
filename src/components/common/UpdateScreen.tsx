import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Sparkles, X } from 'lucide-react';
import { WithinLogo } from '@/components/brand/WithinLogo';
import { isNativeAndroid, WithinUpdater } from '@/services/nativeAudio';
import type { UpdateInfo } from '@/services/updater';

interface UpdateScreenProps {
  update: UpdateInfo | null;
  onDismiss: () => void;
}

export const UpdateScreen: React.FC<UpdateScreenProps> = ({ update, onDismiss }) => {
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isNativeAndroid || !update) return;
    let remove: (() => void) | undefined;
    WithinUpdater.addListener('downloadProgress', (ev) => {
      setProgress(Math.min(100, Math.max(0, Math.round(ev.progress))));
    })
      .then((h) => {
        remove = () => {
          void h.remove();
        };
      })
      .catch(() => {});
    return () => remove?.();
  }, [update]);

  const handleInstall = async () => {
    if (!update) return;
    setError(null);

    if (isNativeAndroid && update.apkUrl) {
      try {
        setDownloading(true);
        setProgress(2);
        await WithinUpdater.downloadAndInstall({
          url: update.apkUrl,
          fileName: `within-${update.latestVersion}.apk`,
        });
      } catch (err) {
        setDownloading(false);
        setError(err instanceof Error ? err.message : 'Download failed. Try again.');
      }
      return;
    }

    if (update.apkUrl || update.releasePageUrl) {
      window.open(update.apkUrl || update.releasePageUrl, '_blank', 'noopener');
    }
  };

  return (
    <AnimatePresence>
      {update && update.hasUpdate && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[95] flex flex-col items-center justify-center bg-void/95 backdrop-blur-xl px-6 text-center"
        >
          <div className="pointer-events-none absolute h-96 w-96 rounded-full bg-violet-brand/25 blur-3xl" />
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative z-10 w-full max-w-md rounded-3xl glass-strong p-8 border border-violet-brand/30 shadow-glow"
          >
            {!downloading && (
              <button
                type="button"
                aria-label="Remind me later"
                onClick={onDismiss}
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X size={16} />
              </button>
            )}

            <div className="mb-6 flex justify-center">
              <WithinLogo size="md" />
            </div>

            <div className="mx-auto mb-4 inline-flex items-center gap-1.5 rounded-full bg-violet-brand/15 border border-violet-brand/30 px-3 py-1 text-xs font-semibold text-violet-highlight">
              <Sparkles size={13} />
              <span>v{update.latestVersion} available</span>
            </div>

            <h1 className="font-display text-2xl font-bold text-white">
              Update and enjoy the music!
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              You&apos;re on v{update.currentVersion}. Upgrade to v{update.latestVersion} for the
              latest playback improvements and fixes.
            </p>

            {update.releaseNotes && (
              <div className="mt-4 max-h-28 overflow-y-auto rounded-2xl bg-elevated/80 border border-white/5 p-3 text-left text-xs text-zinc-300 whitespace-pre-wrap">
                {update.releaseNotes}
              </div>
            )}

            {downloading ? (
              <div className="mt-6 space-y-2.5">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-elevated">
                  <motion.div
                    className="h-full rounded-full bg-brand-gradient"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.2 }}
                  />
                </div>
                <p className="text-xs font-medium text-violet-highlight tabular-nums">
                  Downloading update... {progress}%
                </p>
              </div>
            ) : (
              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={handleInstall}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-gradient py-3.5 text-sm font-semibold text-white shadow-glow transition hover:brightness-110 active:scale-[0.98]"
                >
                  <Download size={18} />
                  Update Now
                </button>
                <button
                  type="button"
                  onClick={onDismiss}
                  className="rounded-2xl py-2.5 text-xs font-medium text-zinc-400 hover:text-white"
                >
                  Maybe later
                </button>
              </div>
            )}

            {error && <p className="mt-3 text-xs text-rose-400">{error}</p>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
