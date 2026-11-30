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
              description: 'Бүгдэд зориулсан ерөнхий суваг',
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
      <div className="flex h-full items-center justify-center bg-[#161513] text-sm text-[#8a847a]">
        Herokis-тай холбогдож байна
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  return (
    <div className="flex h-full overflow-hidden bg-[#161513] text-[#efe9de]">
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
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[#efe9de]/[0.08] bg-[#1c1a18] font-mono text-base text-[#e07a3f]">
            #
          </div>
          <p className="text-sm font-medium text-[#efe9de]">
            {roomsLoading ? 'Сувгуудыг ачаалж байна' : 'Одоогоор суваг алга'}
          </p>
          {!roomsLoading && (
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="mt-4 h-9 rounded-lg bg-[#efe9de] px-4 text-sm font-medium text-[#12110f] transition-[background-color,transform] duration-150 hover:bg-[#e3dbcd] active:scale-[0.98]"
            >
              Шинэ суваг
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
