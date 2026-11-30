import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { MessageSquare } from 'lucide-react';
import { auth, db } from './firebase';
import type { ChatRoom } from './types';
import { getDisplayName } from './utils/user';
import { AuthView } from './components/AuthView';
import { Sidebar } from './components/Sidebar';
import { ChatRoomView } from './components/ChatRoom';
import { CreateRoomModal } from './components/CreateRoomModal';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [, setProfileTick] = useState(0);

  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const seededDefaultRef = useRef(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (!nextUser) {
        setRooms([]);
        setActiveRoomId(null);
        seededDefaultRef.current = false;
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;
    setRoomsLoading(true);

    const roomsQuery = query(collection(db, 'rooms'), orderBy('createdAt', 'asc'));
    const unsub = onSnapshot(
      roomsQuery,
      async (snapshot) => {
        if (snapshot.empty && !seededDefaultRef.current) {
          seededDefaultRef.current = true;
          try {
            await setDoc(doc(db, 'rooms', 'general'), {
              name: 'general',
              description: 'General hangout for everyone on Herokis Chat',
              createdBy: user.uid,
              createdByName: getDisplayName(user),
              createdAt: serverTimestamp(),
            });
          } catch {
            seededDefaultRef.current = false;
          }
          return;
        }

        const list: ChatRoom[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: data.name ?? d.id,
            description: data.description ?? '',
            createdBy: data.createdBy ?? '',
            createdByName: data.createdByName ?? '',
            createdAt: data.createdAt ?? null,
            lastMessageAt: data.lastMessageAt ?? null,
            lastMessageText: data.lastMessageText ?? '',
            lastMessageBy: data.lastMessageBy ?? '',
          };
        });

        setRooms(list);
        setRoomsLoading(false);
        setActiveRoomId((prev) => {
          if (prev && list.some((r) => r.id === prev)) return prev;
          const general = list.find((r) => r.id === 'general');
          return general ? general.id : list[0]?.id ?? null;
        });
      },
      () => {
        setRoomsLoading(false);
      }
    );

    return () => unsub();
  }, [user]);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === activeRoomId) ?? null,
    [rooms, activeRoomId]
  );

  async function handleCreateRoom(name: string, description: string) {
    if (!user) return;
    const docRef = await addDoc(collection(db, 'rooms'), {
      name,
      description,
      createdBy: user.uid,
      createdByName: getDisplayName(user),
      createdAt: serverTimestamp(),
    });
    setActiveRoomId(docRef.id);
  }

  async function handleDeleteRoom(roomId: string) {
    if (!user || roomId === 'general') return;
    await deleteDoc(doc(db, 'rooms', roomId));
  }

  if (authLoading) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-950 text-sm text-slate-400">
        Connecting to Herokis Chat...
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  return (
    <div className="flex h-full overflow-hidden bg-slate-950 text-slate-100">
      <Sidebar
        user={user}
        rooms={rooms}
        activeRoomId={activeRoomId}
        onSelectRoom={setActiveRoomId}
        onOpenCreateRoom={() => setCreateModalOpen(true)}
        onUserUpdated={() => setProfileTick((n) => n + 1)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {activeRoom ? (
        <ChatRoomView
          room={activeRoom}
          user={user}
          onOpenSidebar={() => setMobileSidebarOpen(true)}
          onDeleteRoom={handleDeleteRoom}
        />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-indigo-400 ring-1 ring-slate-800">
            <MessageSquare className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-slate-200">
            {roomsLoading ? 'Loading channels...' : 'No channels available'}
          </p>
          {!roomsLoading && (
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              Create First Channel
            </button>
          )}
        </div>
      )}

      <CreateRoomModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreate={handleCreateRoom}
      />
    </div>
  );
}
