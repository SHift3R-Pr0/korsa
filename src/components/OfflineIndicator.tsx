import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-6 left-4 sm:left-6 z-50 studio-surface-elevated rounded-full px-4 py-2.5 flex items-center gap-2 text-xs font-medium text-amber-200 border border-amber-400/30 shadow-2xl"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0 text-amber-300" />
      <span>Mode hors ligne — Données en cache utilisées</span>
    </div>
  );
};
