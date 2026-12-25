import React from 'react';

interface BrandLoaderProps {
  label?: string;
  fullScreen?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const BrandLoader: React.FC<BrandLoaderProps> = ({
  label,
  fullScreen = false,
  size = 'md',
}) => {
  const ringClass =
    size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-20 w-20' : 'h-14 w-14';
  const barHeight = size === 'sm' ? 'h-3.5' : size === 'lg' ? 'h-7' : 'h-5';

  const core = (
    <div className="flex flex-col items-center justify-center gap-3.5">
      <div className={`relative flex items-center justify-center ${ringClass}`}>
        <div
          className="absolute inset-0 rounded-full animate-spin-slow"
          style={{
            background:
              'conic-gradient(from 0deg, #8B5CF6, #3B82F6, rgba(139,92,246,0.08) 65%, #8B5CF6)',
            WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 0)',
            mask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 0)',
          }}
        />
        <div className={`flex items-end gap-[3px] ${barHeight}`}>
          <span className="w-[3px] h-full rounded-full bg-violet-highlight origin-bottom animate-eq1" />
          <span className="w-[3px] h-full rounded-full bg-violet-brand origin-bottom animate-eq2" />
          <span className="w-[3px] h-full rounded-full bg-blue-brand origin-bottom animate-eq3" />
          <span className="w-[3px] h-full rounded-full bg-violet-highlight origin-bottom animate-eq4" />
        </div>
      </div>
      {label && <p className="text-xs font-medium tracking-wide text-zinc-400">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-void">
        <div className="pointer-events-none absolute h-64 w-64 rounded-full bg-violet-brand/15 blur-3xl" />
        {core}
      </div>
    );
  }

  return core;
};
