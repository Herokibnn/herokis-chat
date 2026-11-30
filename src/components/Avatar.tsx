import { useState } from 'react';
import { getAvatarColor, getInitials } from '../utils/user';

interface AvatarProps {
  name: string;
  photoUrl?: string;
  uid: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-sm',
  lg: 'h-11 w-11 text-base',
};

export function Avatar({ name, photoUrl, uid, size = 'md' }: AvatarProps) {
  const [imgError, setImgError] = useState(false);

  if (photoUrl && !imgError) {
    return (
      <img
        src={photoUrl}
        alt={name}
        onError={() => setImgError(true)}
        referrerPolicy="no-referrer"
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-full object-cover ring-1 ring-white/10`}
      />
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} ${getAvatarColor(uid)} flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-1 ring-white/10 select-none`}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
}
