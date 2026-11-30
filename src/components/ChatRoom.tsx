import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limitToLast,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { Check, Hash, Menu, Pencil, Send, Trash2, X } from 'lucide-react';
import { db } from '../firebase';
import type { ChatMessage, ChatRoom } from '../types';
import { formatDayLabel, formatTime, getDisplayName } from '../utils/user';
import { Avatar } from './Avatar';

interface ChatRoomProps {
  room: ChatRoom;
  user: User;
  onOpenSidebar: () => void;
  onDeleteRoom: (roomId: string) => Promise<void>;
}

export function ChatRoomView({ room, user, onOpenSidebar, onDeleteRoom }: ChatRoomProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const shouldStickToBottom = useRef(true);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    setEditingId(null);
    shouldStickToBottom.current = true;

    const messagesQuery = query(
      collection(db, 'rooms', room.id, 'messages'),
      orderBy('createdAt', 'asc'),
      limitToLast(150)
    );

    const unsub = onSnapshot(
      messagesQuery,
      (snapshot) => {
        const items: ChatMessage[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            text: data.text ?? '',
            uid: data.uid ?? '',
            authorName: data.authorName ?? 'User',
            authorPhoto: data.authorPhoto ?? '',
            createdAt: data.createdAt ?? null,
            editedAt: data.editedAt ?? null,
          };
        });
        setMessages(items);
        setLoading(false);
      },
      (err) => {
        setError(err.message || 'Unable to load messages.');
        setLoading(false);
      }
    );

    return () => unsub();
  }, [room.id]);

  useEffect(() => {
    if (shouldStickToBottom.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  function handleScroll() {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    shouldStickToBottom.current = distanceFromBottom < 120;
  }

  async function sendMessage() {
    const text = draft.trim();
    if (!text || sending) return;

    const clampedText = text.slice(0, 2000);
    const authorName = getDisplayName(user);
    const authorPhoto = (user.photoURL ?? '').slice(0, 500);

    setSending(true);
    setError(null);
    shouldStickToBottom.current = true;

    try {
      const batch = writeBatch(db);
      const messageRef = doc(collection(db, 'rooms', room.id, 'messages'));
      const roomRef = doc(db, 'rooms', room.id);

      batch.set(messageRef, {
        text: clampedText,
        uid: user.uid,
        authorName,
        authorPhoto,
        createdAt: serverTimestamp(),
      });

      batch.update(roomRef, {
        lastMessageAt: serverTimestamp(),
        lastMessageText: clampedText.slice(0, 200),
        lastMessageBy: authorName,
      });

      setDraft('');
      await batch.commit();
    } catch (err) {
      setDraft(clampedText);
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  }

  async function handleSaveEdit(messageId: string) {
    const trimmed = editingText.trim().slice(0, 2000);
    if (!trimmed || savingEdit) return;
    setSavingEdit(true);
    try {
      await updateDoc(doc(db, 'rooms', room.id, 'messages', messageId), {
        text: trimmed,
        editedAt: serverTimestamp(),
      });
      setEditingId(null);
      setEditingText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to edit message.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteMessage(messageId: string) {
    try {
      await deleteDoc(doc(db, 'rooms', room.id, 'messages', messageId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete message.');
    }
  }

  const canDeleteRoom = room.createdBy === user.uid && room.id !== 'general';

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-slate-950">
      {/* Header */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800/80 bg-slate-900/60 px-4 backdrop-blur">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
            aria-label="Open channels"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex min-w-0 items-center gap-2">
            <Hash className="h-5 w-5 shrink-0 text-indigo-400" />
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-white">{room.name}</h2>
              {room.description && (
                <p className="truncate text-xs text-slate-400">{room.description}</p>
              )}
            </div>
          </div>
        </div>

        {canDeleteRoom && (
          <button
            type="button"
            onClick={() => void onDeleteRoom(room.id)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
            title="Delete room"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Delete room</span>
          </button>
        )}
      </header>

      {/* Error banner */}
      {error && (
        <div className="mx-4 mt-3 flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="ml-3 rounded p-0.5 hover:bg-rose-500/20"
            aria-label="Dismiss error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Messages Feed */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-5"
      >
        {loading ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-indigo-400 ring-1 ring-slate-800">
              <Hash className="h-6 w-6" />
            </div>
            <p className="text-sm font-medium text-slate-200">Welcome to #{room.name}</p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              No messages here yet. Send the first message below!
            </p>
          </div>
        ) : (
          <div className="mx-auto max-w-4xl space-y-1">
            {messages.map((msg, idx) => {
              const prev = idx > 0 ? messages[idx - 1] : null;
              const msgDate = msg.createdAt?.toDate() ?? null;
              const prevDate = prev?.createdAt?.toDate() ?? null;

              const showDayDivider =
                msgDate &&
                (!prevDate || msgDate.toDateString() !== prevDate.toDateString());

              const isGrouped =
                !showDayDivider &&
                prev?.uid === msg.uid &&
                msgDate &&
                prevDate &&
                msgDate.getTime() - prevDate.getTime() < 5 * 60 * 1000;

              const isOwn = msg.uid === user.uid;
              const isEditing = editingId === msg.id;

              return (
                <div key={msg.id}>
                  {showDayDivider && msgDate && (
                    <div className="my-4 flex items-center gap-3">
                      <div className="h-px flex-1 bg-slate-800/80" />
                      <span className="rounded-full border border-slate-800 bg-slate-900 px-3 py-0.5 text-[11px] font-medium text-slate-400">
                        {formatDayLabel(msgDate)}
                      </span>
                      <div className="h-px flex-1 bg-slate-800/80" />
                    </div>
                  )}

                  <div
                    className={`group relative flex items-start gap-3 rounded-xl px-2.5 py-1 transition hover:bg-slate-900/70 ${
                      isGrouped ? '' : 'mt-3 pt-1.5'
                    }`}
                  >
                    {isGrouped ? (
                      <div className="w-9 shrink-0 pt-0.5 text-right text-[10px] text-slate-600 opacity-0 transition group-hover:opacity-100">
                        {msgDate
                          ? msgDate.toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : ''}
                      </div>
                    ) : (
                      <Avatar
                        name={msg.authorName}
                        photoUrl={msg.authorPhoto}
                        uid={msg.uid}
                        size="md"
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      {!isGrouped && (
                        <div className="mb-0.5 flex items-baseline gap-2">
                          <span
                            className={`text-sm font-semibold ${
                              isOwn ? 'text-indigo-300' : 'text-white'
                            }`}
                          >
                            {msg.authorName}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {formatTime(msgDate)}
                          </span>
                        </div>
                      )}

                      {isEditing ? (
                        <div className="mt-1 flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={2000}
                            autoFocus
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                void handleSaveEdit(msg.id);
                              } else if (e.key === 'Escape') {
                                setEditingId(null);
                              }
                            }}
                            className="min-w-0 flex-1 rounded-lg border border-indigo-500/60 bg-slate-900 px-3 py-1.5 text-sm text-white outline-none"
                          />
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => void handleSaveEdit(msg.id)}
                            className="rounded-lg bg-indigo-600 p-1.5 text-white hover:bg-indigo-500"
                            aria-label="Save edit"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
                            aria-label="Cancel edit"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <p className="break-words whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                          {msg.text}
                          {msg.editedAt && (
                            <span className="ml-1.5 text-[10px] text-slate-500">(edited)</span>
                          )}
                        </p>
                      )}
                    </div>

                    {isOwn && !isEditing && (
                      <div className="flex shrink-0 items-center gap-1 opacity-0 transition group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(msg.id);
                            setEditingText(msg.text);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                          title="Edit message"
                          aria-label="Edit message"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteMessage(msg.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                          title="Delete message"
                          aria-label="Delete message"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-slate-800/80 bg-slate-900/50 px-4 py-3"
      >
        <div className="mx-auto flex max-w-4xl items-end gap-2 rounded-2xl border border-slate-800 bg-slate-900 px-3 py-2 focus-within:border-indigo-500/70">
          <textarea
            rows={1}
            maxLength={2000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Message #${room.name} (Enter to send, Shift+Enter for newline)`}
            className="max-h-36 min-h-[38px] flex-1 resize-none bg-transparent py-1.5 text-sm text-white placeholder-slate-500 outline-none"
          />
          {draft.length > 1600 && (
            <span className="pb-2 text-[11px] text-slate-400">{draft.length}/2000</span>
          )}
          <button
            type="submit"
            disabled={!draft.trim() || sending}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
