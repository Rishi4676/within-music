import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Network } from '@capacitor/network';
import { AnimatePresence, motion } from 'framer-motion';
import { WifiOff, Gauge } from 'lucide-react';

interface NetworkInfoLike {
  effectiveType?: string;
  downlink?: number;
  addEventListener?: (event: string, listener: () => void) => void;
  removeEventListener?: (event: string, listener: () => void) => void;
}

export const NetworkBanner: React.FC = () => {
  const [offline, setOffline] = useState(!navigator.onLine);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    let mounted = true;
    const onOnline = () => mounted && setOffline(false);
    const onOffline = () => mounted && setOffline(true);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    let removeCapListener: (() => void) | undefined;
    if (Capacitor.isNativePlatform()) {
      Network.getStatus()
        .then((s) => mounted && setOffline(!s.connected))
        .catch(() => {});
      Network.addListener('networkStatusChange', (s) => {
        if (mounted) setOffline(!s.connected);
      })
        .then((handle) => {
          removeCapListener = () => {
            void handle.remove();
          };
        })
        .catch(() => {});
    }

    const conn = (navigator as Navigator & { connection?: NetworkInfoLike }).connection;
    const checkSpeed = () => {
      if (!conn || !mounted) return;
      const isSlow =
        conn.effectiveType === '2g' ||
        conn.effectiveType === 'slow-2g' ||
        (typeof conn.downlink === 'number' && conn.downlink > 0 && conn.downlink < 0.7);
      setSlow(isSlow);
    };
    checkSpeed();
    conn?.addEventListener?.('change', checkSpeed);

    return () => {
      mounted = false;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      removeCapListener?.();
      conn?.removeEventListener?.('change', checkSpeed);
    };
  }, []);

  return (
    <AnimatePresence>
      {offline ? (
        <motion.div
          key="offline"
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          className="fixed left-1/2 top-4 z-[80] -translate-x-1/2 safe-area-top"
        >
          <div className="flex items-center gap-2.5 rounded-full bg-rose-950/95 border border-rose-500/40 px-4 py-2 text-xs font-medium text-rose-100 shadow-2xl backdrop-blur-lg">
            <WifiOff size={15} className="text-rose-400" />
            <span>No Internet — reconnect to stream music</span>
          </div>
        </motion.div>
      ) : slow ? (
        <motion.div
          key="slow"
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          className="fixed left-1/2 top-4 z-[80] -translate-x-1/2 safe-area-top"
        >
          <div className="flex items-center gap-2.5 rounded-full bg-amber-950/90 border border-amber-500/40 px-4 py-2 text-xs font-medium text-amber-100 shadow-2xl backdrop-blur-lg">
            <Gauge size={15} className="text-amber-400" />
            <span>Slow connection — consider Data Saver in Settings</span>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};
