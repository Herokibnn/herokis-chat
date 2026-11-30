import type { User } from 'firebase/auth';

const AVATAR_SWATCHES = [
  'bg-[#3b332b] text-[#efe9de]',
  'bg-[#2d3832] text-[#dcebe2]',
  'bg-[#3c2f2d] text-[#f2deda]',
  'bg-[#2e353d] text-[#dce5ef]',
  'bg-[#3a362a] text-[#efe8d5]',
  'bg-[#35303b] text-[#e7dff0]',
];

export function getDisplayName(user: Pick<User, 'displayName' | 'email' | 'isAnonymous'>): string {
  const name = user.displayName?.trim();
  if (name) return name.slice(0, 50);
  if (user.email) return user.email.split('@')[0].slice(0, 50);
  return user.isAnonymous ? 'Зочин' : 'Хэрэглэгч';
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function getAvatarSwatch(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return AVATAR_SWATCHES[Math.abs(hash) % AVATAR_SWATCHES.length];
}

export function formatTime(date: Date | null | undefined): string {
  if (!date) return 'Илгээж байна';
  return date.toLocaleTimeString('mn-MN', { hour: '2-digit', minute: '2-digit' });
}

export function formatDayLabel(date: Date): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86_400_000);
  if (diffDays === 0) return 'Өнөөдөр';
  if (diffDays === 1) return 'Өчигдөр';
  return date.toLocaleDateString('mn-MN', { month: 'short', day: 'numeric', year: 'numeric' });
}
