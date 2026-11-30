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
import { ArrowUp, Check, Menu, Pencil, Trash2, X } from 'lucide-react';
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
            authorName: data.authorName ?? 'Хэрэглэгч',
            authorPhoto: data.authorPhoto ?? '',
            createdAt: data.createdAt ?? null,
            editedAt: data.editedAt ?? null,
          };
        });
        setMessages(items);
        setLoading(false);
      },
      (err) => {
        setError(err.message || 'Зурвас ачаалж чадсангүй');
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
      setError(err instanceof Error ? err.message : 'Зурвас илгээж чадсангүй');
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
      setError(err instanceof Error ? err.message : 'Зурвас засаж чадсангүй');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteMessage(messageId: string) {
    try {
      await deleteDoc(doc(db, 'rooms', room.id, 'messages', messageId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Зурвас устгаж чадсангүй');
    }
  }

  const canDeleteRoom = room.createdBy === user.uid && room.id !== 'general';

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-[#161513]">
      {/* Header */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#efe9de]/[0.08] px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#aaa398] transition-colors duration-150 hover:bg-[#262421] hover:text-[#efe9de] lg:hidden"
            aria-label="Сувгууд нээх"
          >
            <Menu className="h-4 w-4" strokeWidth={1.5} />
          </button>

          <div className="flex min-w-0 items-baseline gap-3">
            <h1 className="flex items-baseline gap-2 truncate text-base font-medium text-[#efe9de]">
              <span className="font-mono text-[#e07a3f]">#</span>
              <span className="truncate">{room.name}</span>
            </h1>
            {room.description && (
              <p className="hidden truncate text-sm text-[#8a847a] sm:block">
                {room.description}
              </p>
            )}
          </div>
        </div>

        {canDeleteRoom && (
          <button
            type="button"
            onClick={() => void onDeleteRoom(room.id)}
            className="flex h-8 items-center gap-2 rounded-lg border border-[#efe9de]/[0.08] bg-[#1c1a18] px-3 text-xs font-medium text-[#aaa398] transition-colors duration-150 hover:border-[#e5484d]/30 hover:text-[#f2a2a5]"
            title="Суваг устгах"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
            <span className="hidden sm:inline">Суваг устгах</span>
          </button>
        )}
      </header>

      {/* Error banner */}
      {error && (
        <div className="mx-6 mt-4 flex items-center justify-between rounded-lg border border-[#e5484d]/25 bg-[#e5484d]/10 px-4 py-2 text-xs text-[#f2a2a5]">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="ml-3 flex h-6 w-6 items-center justify-center rounded hover:bg-[#e5484d]/15"
            aria-label="Алдааг хаах"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      )}

      {/* Messages Feed */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-6 py-6"
      >
        {loading ? (
          <div className="flex h-full items-center justify-center text-sm text-[#8a847a]">
            Зурвасуудыг ачаалж байна
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[#efe9de]/[0.08] bg-[#1c1a18] font-mono text-base text-[#e07a3f]">
              #
            </div>
            <p className="text-sm font-medium text-[#efe9de]">
              #{room.name} сувагт зурвас алга
            </p>
            <p className="mt-1 text-xs tracking-[0.01em] text-[#8a847a]">
              Эхний зурвасаа доор бичнэ үү
            </p>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-1">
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
                    <div className="my-6 flex items-center gap-3">
                      <div className="h-px flex-1 bg-[#efe9de]/[0.08]" />
                      <span className="font-mono text-xs text-[#8a847a] tabular-nums">
                        {formatDayLabel(msgDate)}
                      </span>
                      <div className="h-px flex-1 bg-[#efe9de]/[0.08]" />
                    </div>
                  )}

                  <div
                    className={`group relative flex items-start gap-3 rounded-lg px-3 py-1 transition-colors duration-150 hover:bg-[#1c1a18] ${
                      isGrouped ? '' : 'mt-4 pt-2'
                    }`}
                  >
                    {isGrouped ? (
                      <div className="w-9 shrink-0 pt-1 text-right font-mono text-xs text-[#8a847a] tabular-nums opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                        {msgDate
                          ? msgDate.toLocaleTimeString('mn-MN', {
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
                        <div className="mb-1 flex items-baseline gap-2">
                          <span
                            className={`text-sm font-medium ${
                              isOwn ? 'text-[#e07a3f]' : 'text-[#efe9de]'
                            }`}
                          >
                            {msg.authorName}
                          </span>
                          <span className="font-mono text-xs text-[#8a847a] tabular-nums">
                            {formatTime(msgDate)}
                          </span>
                        </div>
                      )}

                      {isEditing ? (
                        <div className="mt-1 space-y-2">
                          <div className="flex items-center gap-2">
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
                              className="h-9 min-w-0 flex-1 rounded-lg border border-[#e07a3f] bg-[#12110f] px-3 text-sm text-[#efe9de] outline-none"
                            />
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={() => void handleSaveEdit(msg.id)}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#efe9de] text-[#12110f] transition-colors duration-150 hover:bg-[#e3dbcd]"
                              aria-label="Засвар хадгалах"
                            >
                              <Check className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#efe9de]/[0.08] bg-[#262421] text-[#aaa398] transition-colors duration-150 hover:text-[#efe9de]"
                              aria-label="Засвар цуцлах"
                            >
                              <X className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-[#8a847a]">
                            <kbd className="rounded border border-[#efe9de]/[0.1] bg-[#262421] px-1 font-mono text-xs text-[#aaa398]">
                              Enter
                            </kbd>
                            <span>хадгалах</span>
                            <kbd className="rounded border border-[#efe9de]/[0.1] bg-[#262421] px-1 font-mono text-xs text-[#aaa398]">
                              Esc
                            </kbd>
                            <span>цуцлах</span>
                          </div>
                        </div>
                      ) : (
                        <p className="break-words whitespace-pre-wrap text-[15px] leading-[22px] text-[#efe9de]/95">
                          {msg.text}
                          {msg.editedAt && (
                            <span className="ml-2 font-mono text-xs text-[#8a847a]">
                              зассан
                            </span>
                          )}
                        </p>
                      )}
                    </div>

                    {isOwn && !isEditing && (
                      <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(msg.id);
                            setEditingText(msg.text);
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8a847a] transition-colors duration-150 hover:bg-[#262421] hover:text-[#efe9de]"
                          title="Зурвас засах"
                          aria-label="Зурвас засах"
                        >
                          <Pencil className="h-4 w-4" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteMessage(msg.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8a847a] transition-colors duration-150 hover:bg-[#262421] hover:text-[#e5484d]"
                          title="Зурвас устгах"
                          aria-label="Зурвас устгах"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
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
        className="shrink-0 border-t border-[#efe9de]/[0.08] px-6 py-4"
      >
        <div className="mx-auto max-w-3xl">
          <div className="flex items-end gap-2 rounded-2xl border border-[#efe9de]/[0.08] bg-[#1c1a18] p-2 transition-colors duration-150 focus-within:border-[#efe9de]/[0.2]">
            <textarea
              rows={1}
              maxLength={2000}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`#${room.name} сувагт бичих`}
              className="max-h-36 min-h-9 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-[#efe9de] placeholder-[#8a847a] outline-none"
            />
            {draft.length > 1600 && (
              <span className="pb-2 font-mono text-xs text-[#8a847a] tabular-nums">
                {draft.length}/2000
              </span>
            )}
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e07a3f] text-[#12110f] transition-[background-color,transform] duration-150 hover:bg-[#ea894f] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#262421] disabled:text-[#8a847a]"
              aria-label="Зурвас илгээх"
            >
              <ArrowUp className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
          <div className="mt-2 hidden items-center justify-end gap-3 text-xs text-[#8a847a] sm:flex">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-[#efe9de]/[0.08] bg-[#1c1a18] px-1 font-mono text-xs text-[#aaa398]">
                Enter
              </kbd>
              <span>илгээх</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-[#efe9de]/[0.08] bg-[#1c1a18] px-1 font-mono text-xs text-[#aaa398]">
                Shift + Enter
              </kbd>
              <span>шинэ мөр</span>
            </span>
          </div>
        </div>
      </form>
    </div>
  );
}
