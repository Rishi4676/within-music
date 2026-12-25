import React from 'react';
import { Wrench } from 'lucide-react';
import { WithinLogo } from '@/components/brand/WithinLogo';
import type { MaintenanceConfig } from '@/types';

interface MaintenanceGateProps {
  config: MaintenanceConfig;
}

export const MaintenanceGate: React.FC<MaintenanceGateProps> = ({ config }) => {
  if (!config.enabled) return null;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-void px-6 text-center">
      <div className="pointer-events-none absolute h-80 w-80 rounded-full bg-violet-brand/20 blur-3xl" />
      <div className="relative z-10 flex max-w-md flex-col items-center gap-5 rounded-3xl glass-strong p-8">
        <WithinLogo size="md" showWordmark />
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-brand/15 text-violet-highlight border border-violet-brand/30">
          <Wrench size={22} />
        </div>
        <h1 className="font-display text-2xl font-bold text-white">
          {config.title || 'Tuning the frequencies'}
        </h1>
        <p className="text-sm leading-relaxed text-zinc-400">
          {config.message ||
            'WITHIN is undergoing quick scheduled maintenance. We will be back right within reach shortly.'}
        </p>
        {config.estimatedEnd && (
          <p className="rounded-full bg-white/5 border border-white/10 px-4 py-1.5 text-xs font-medium text-violet-highlight">
            Estimated return: {config.estimatedEnd}
          </p>
        )}
      </div>
    </div>
  );
};
