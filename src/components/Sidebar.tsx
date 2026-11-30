import { useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { updateProfile, signOut } from 'firebase/auth';
import { Check, LogOut, Pencil, Plus, X } from 'lucide-react';
import { auth } from '../firebase';
import type { ChatRoom } from '../types';
import { getDisplayName } from '../utils/user';
import { Avatar } from './Avatar';
import { BrandMark } from './BrandMark';

interface SidebarProps {
  user: User;
  rooms: ChatRoom[];
  activeRoomId: string | null;
  onSelectRoom: (roomId: string) => void;
  onOpenCreateRoom: () => void;
  onUserUpdated: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  user,
  rooms,
  activeRoomId,
  onSelectRoom,
  onOpenCreateRoom,
  onUserUpdated,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(getDisplayName(user));
  const [savingName, setSavingName] = useState(false);

  const displayName = getDisplayName(user);

  async function handleSaveName(e: FormEvent) {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed) return;
    setSavingName(true);
    try {
      await updateProfile(user, { displayName: trimmed.slice(0, 50) });
      onUserUpdated();
      setEditingName(false);
    } finally {
      setSavingName(false);
    }
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[264px] shrink-0 flex-col border-r border-[#efe9de]/[0.08] bg-[#12110f] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#efe9de]/[0.08] px-4">
          <div className="flex items-center gap-3">
            <BrandMark className="h-5 w-5 shrink-0" />
            <div className="flex items-baseline gap-2">
              <span className="text-base font-medium tracking-[-0.01em] text-[#efe9de]">
                Herokis
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#8a847a]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#4cc38a]" />
                Online
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8a847a] transition-colors duration-150 hover:bg-[#262421] hover:text-[#efe9de] lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Section Label */}
        <div className="mt-6 mb-2 flex items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium tracking-[0.01em] text-[#8a847a]">
              Channels
            </span>
            <span className="font-mono text-xs text-[#8a847a] tabular-nums">
              {rooms.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenCreateRoom}
            className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-[#aaa398] transition-colors duration-150 hover:bg-[#262421] hover:text-[#efe9de]"
            title="New channel"
          >
            <Plus className="h-4 w-4" strokeWidth={1.5} />
            <span>New</span>
          </button>
        </div>

        {/* Room List */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {rooms.map((room) => {
            const isActive = room.id === activeRoomId;
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => {
                  onSelectRoom(room.id);
                  onCloseMobile();
                }}
                className={`flex h-9 w-full items-center gap-2 rounded-lg px-3 text-left transition-colors duration-150 ${
                  isActive
                    ? 'bg-[#262421] text-[#efe9de] shadow-[inset_0_1px_0_rgba(239,233,222,0.08)]'
                    : 'text-[#aaa398] hover:bg-[#1c1a18] hover:text-[#efe9de]'
                }`}
              >
                <span
                  className={`w-4 shrink-0 text-center font-mono text-sm ${
                    isActive ? 'text-[#e07a3f]' : 'text-[#8a847a]'
                  }`}
                >
                  #
                </span>
                <span className="truncate text-sm font-normal">{room.name}</span>
              </button>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="shrink-0 border-t border-[#efe9de]/[0.08] p-3">
          {editingName ? (
            <form onSubmit={handleSaveName} className="flex items-center gap-2">
              <input
                type="text"
                maxLength={50}
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setEditingName(false);
                    setDraftName(displayName);
                  }
                }}
                className="h-8 min-w-0 flex-1 rounded-lg border border-[#efe9de]/[0.14] bg-[#1c1a18] px-2 text-sm text-[#efe9de] outline-none focus:border-[#e07a3f]"
              />
              <button
                type="submit"
                disabled={savingName}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#efe9de] text-[#12110f] transition-colors duration-150 hover:bg-[#e3dbcd]"
                aria-label="Save display name"
              >
                <Check className="h-4 w-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingName(false);
                  setDraftName(displayName);
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#8a847a] transition-colors duration-150 hover:bg-[#262421] hover:text-[#efe9de]"
                aria-label="Cancel"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </form>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={displayName} photoUrl={user.photoURL ?? ''} uid={user.uid} size="sm" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="truncate text-sm font-medium text-[#efe9de]">
                      {displayName}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftName(displayName);
                        setEditingName(true);
                      }}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#8a847a] transition-colors duration-150 hover:bg-[#262421] hover:text-[#efe9de]"
                      title="Edit display name"
                      aria-label="Edit display name"
                    >
                      <Pencil className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </div>
                  <p className="truncate text-xs tracking-[0.01em] text-[#8a847a]">
                    {user.isAnonymous ? 'Guest session' : user.email ?? 'Signed in'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => signOut(auth)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#8a847a] transition-colors duration-150 hover:bg-[#262421] hover:text-[#e5484d]"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
