import React, { useEffect, useState } from 'react';
import { Disc3 } from 'lucide-react';

interface ArtworkProps {
  src?: string;
  alt: string;
  className?: string;
  rounded?: string;
  fallbackIconSize?: number;
}

export const Artwork: React.FC<ArtworkProps> = ({
  src,
  alt,
  className = 'h-12 w-12',
  rounded = 'rounded-xl',
  fallbackIconSize = 20,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-violet-brand/30 via-elevated to-blue-brand/25 border border-white/5 ${rounded} ${className}`}
        aria-label={alt}
      >
        <Disc3 size={fallbackIconSize} className="text-violet-highlight/70" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`shrink-0 object-cover bg-elevated ${rounded} ${className}`}
    />
  );
};
