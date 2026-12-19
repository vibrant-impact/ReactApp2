import React, { useState, useEffect } from 'react';
import { Compass } from 'lucide-react';
import { AnimalCategory } from '../types';
import { getFallbackPhoto } from '../utils/wildlifeHelpers';

interface WildlifePhotoProps {
  src?: string;
  category: AnimalCategory | string;
  alt: string;
  className?: string;
}

// Render live wildlife photos with category fallback art if a remote URL fails
export const WildlifePhoto: React.FC<WildlifePhotoProps> = ({
  src,
  category,
  alt,
  className = 'w-full h-full object-cover',
}) => {
  const fallbackPhoto = getFallbackPhoto(category);
  const [currentSrc, setCurrentSrc] = useState<string>(src || fallbackPhoto);
  const [failedCompletely, setFailedCompletely] = useState(false);

  useEffect(() => {
    setCurrentSrc(src || fallbackPhoto);
    setFailedCompletely(false);
  }, [src, fallbackPhoto]);

  if (failedCompletely) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#F1F5F9] to-[#E2E8F0] flex flex-col items-center justify-center p-4 text-[#64748B]">
        <Compass className="w-7 h-7 text-[#94A3B8]" aria-hidden="true" />
        <span className="mt-2 text-xs font-medium text-center line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      className={className}
      onError={() => {
        if (currentSrc !== fallbackPhoto) {
          setCurrentSrc(fallbackPhoto);
        } else {
          setFailedCompletely(true);
        }
      }}
    />
  );
};