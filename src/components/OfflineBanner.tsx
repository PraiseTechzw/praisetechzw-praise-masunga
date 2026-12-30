import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { OUTBOX_EVENT, getOfflineQueue } from '../lib/offlineCache';

interface OfflineBannerProps {
  syncingCount?: number;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({ syncingCount = 0 }) => {
  const { isOnline, lastChangedAt } = useOnlineStatus();
  const [queuedCount, setQueuedCount] = useState<number>(() => getOfflineQueue().length);
  const [showReconnected, setShowReconnected] = useState(false);

  useEffect(() => {
    const syncQueueCount = () => setQueuedCount(getOfflineQueue().length);
    window.addEventListener(OUTBOX_EVENT, syncQueueCount);
    window.addEventListener('storage', syncQueueCount);
    return () => {
      window.removeEventListener(OUTBOX_EVENT, syncQueueCount);
      window.removeEventListener('storage', syncQueueCount);
    };
  }, []);

  useEffect(() => {
    if (isOnline && lastChangedAt !== null) {
      setShowReconnected(true);
      const timer = window.setTimeout(() => setShowReconnected(false), 3800);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [isOnline, lastChangedAt]);

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          key="offline-pill"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.22 }}
          className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2.5 rounded-full border border-amber-400/45 bg-[#1B1307]/95 px-4 py-2 text-xs font-semibold text-amber-100 shadow-[0_14px_34px_rgba(0,0,0,0.55)] backdrop-blur-xl"
        >
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-400" />
          </span>
          <WifiOff className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
          <span>
            Offline mode · Using cached data
            {queuedCount > 0 ? ` (${queuedCount} pending sync)` : ''}
          </span>
        </motion.div>
      )}

      {isOnline && (showReconnected || syncingCount > 0) && (
        <motion.div
          key="online-pill"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.22 }}
          className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-full border border-emerald-400/40 bg-[#0A1F18]/95 px-4 py-2 text-xs font-semibold text-emerald-100 shadow-[0_14px_34px_rgba(0,0,0,0.5)] backdrop-blur-xl"
        >
          {syncingCount > 0 ? (
            <RefreshCw className="h-3.5 w-3.5 text-emerald-300 animate-spin shrink-0" aria-hidden="true" />
          ) : (
            <Wifi className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
          )}
          <span>
            {syncingCount > 0
              ? `Syncing ${syncingCount} queued item${syncingCount === 1 ? '' : 's'}…`
              : 'Back online · Synced'}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
