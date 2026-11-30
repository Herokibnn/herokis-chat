import type { Timestamp } from 'firebase/firestore';

export interface ChatRoom {
  id: string;
  name: string;
  description: string;
  createdBy: string;
  createdByName: string;
  createdAt: Timestamp | null;
  lastMessageAt?: Timestamp | null;
  lastMessageText?: string;
  lastMessageBy?: string;
}

export interface ChatMessage {
  id: string;
  text: string;
  uid: string;
  authorName: string;
  authorPhoto: string;
  createdAt: Timestamp | null;
  editedAt?: Timestamp | null;
}
