import { useState } from 'react';
import { getAvatarSwatch, getInitials } from '../utils/user';

interface AvatarProps {
  name: string;
  photoUrl?: string;
  uid: string;
  size?: 'sm' | 'md';
}

const SIZE_CLASSES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-xs',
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
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-full object-cover ring-1 ring-[#efe9de]/10`}
      />
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} ${getAvatarSwatch(uid)} flex shrink-0 items-center justify-center rounded-full font-medium tracking-[0.01em] ring-1 ring-[#efe9de]/10 select-none`}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
}
