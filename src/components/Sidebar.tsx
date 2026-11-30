import { useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { updateProfile, signOut } from 'firebase/auth';
import { Check, Hash, LogOut, MessageSquare, Pencil, Plus, X } from 'lucide-react';
import { auth } from '../firebase';
import type { ChatRoom } from '../types';
import { getDisplayName } from '../utils/user';
import { Avatar } from './Avatar';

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
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-800/80 bg-slate-900 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800/80 px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/30">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white">Herokis Chat</div>
              <div className="text-[11px] text-emerald-400">Live • Firestore</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Rooms Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
            Channels ({rooms.length})
          </span>
          <button
            type="button"
            onClick={onOpenCreateRoom}
            className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-xs font-medium text-slate-200 transition hover:bg-indigo-600 hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
        </div>

        {/* Room List */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-1">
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
                className={`group flex w-full flex-col rounded-xl px-3 py-2.5 text-left transition ${
                  isActive
                    ? 'bg-indigo-600/20 text-white ring-1 ring-indigo-500/40'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Hash
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                  />
                  <span className="truncate text-sm font-medium">{room.name}</span>
                </div>
                {room.lastMessageText ? (
                  <p className="mt-1 truncate pl-6 text-xs text-slate-400">
                    {room.lastMessageBy ? `${room.lastMessageBy}: ` : ''}
                    {room.lastMessageText}
                  </p>
                ) : room.description ? (
                  <p className="mt-1 truncate pl-6 text-xs text-slate-500">{room.description}</p>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="shrink-0 border-t border-slate-800/80 bg-slate-950/50 p-3">
          {editingName ? (
            <form onSubmit={handleSaveName} className="flex items-center gap-1.5">
              <input
                type="text"
                maxLength={50}
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={savingName}
                className="rounded-lg bg-indigo-600 p-1.5 text-white hover:bg-indigo-500"
                aria-label="Save display name"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingName(false);
                  setDraftName(displayName);
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Cancel"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar name={displayName} photoUrl={user.photoURL ?? ''} uid={user.uid} size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="truncate text-sm font-medium text-white">{displayName}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftName(displayName);
                        setEditingName(true);
                      }}
                      className="rounded p-0.5 text-slate-500 transition hover:bg-slate-800 hover:text-slate-200"
                      title="Edit display name"
                      aria-label="Edit display name"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                  </div>
                  <p className="truncate text-[11px] text-slate-400">
                    {user.isAnonymous ? 'Guest session' : user.email ?? 'Signed in'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => signOut(auth)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-rose-400"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
