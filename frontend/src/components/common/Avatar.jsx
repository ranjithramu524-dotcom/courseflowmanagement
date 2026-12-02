import { useState } from 'react';
import { getInitials, getPhotoUrl } from '../../utils/academicData';

const SIZE_MAP = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-16 w-16 text-lg',
  xl: 'h-24 w-24 text-2xl',
};

export default function Avatar({ src, name, size = 'md', className = '' }) {
  const [imgError, setImgError] = useState(false);
  const resolvedUrl = getPhotoUrl(src);
  const sizeClass = SIZE_MAP[size] || SIZE_MAP.md;

  if (resolvedUrl && !imgError) {
    return (
      <img
        src={resolvedUrl}
        alt={name || 'Student'}
        onError={() => setImgError(true)}
        className={`${sizeClass} shrink-0 rounded-2xl object-cover ring-2 ring-crimson-500/20 dark:ring-crimson-400/25 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} shrink-0 flex items-center justify-center rounded-2xl bg-gradient-to-br from-obsidian-900 via-crimson-700 to-crimson-500 font-bold text-white shadow-sm ring-2 ring-crimson-500/20 ${className}`}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
}
