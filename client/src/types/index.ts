/**
 * Core Application Types
 * Centralized type definitions for the entire application
 */

/* Base entity interface that all entities extend*/
export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt?: string;
}

/* User-related types */
export interface User extends BaseEntity {
  name: string;
  email: string;
  avatarUrl?: string;
  lastSeenAt?: string;
  isOnline?: boolean;
}

/* Authentication types */
export interface AuthSession {
  token: string;
  user: User;
  expiresAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials extends LoginCredentials {
  name: string;
}

/* Message types */
export type MessageStatus =
  | "pending"
  | "sent"
  | "delivered"
  | "read"
  | "failed";

export type MessageType = "text" | "image" | "file" | "voice" | "system";

export interface Message extends BaseEntity {
  conversationId: string;
  senderId: string;
  receiverId: string;
  type: MessageType;
  body: string;
  status: MessageStatus;
  clientMessageId: string;
  deliveredAt?: string;
  readAt?: string;
  attachment?: MessageAttachment;
  replyToMessageId?: string;
  reactions?: MessageReaction[];
}

export interface MessageAttachment {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  url: string;
  thumbnailUrl?: string;
}

export interface MessageReaction {
  emoji: string;
  userId: string;
  createdAt: string;
}

/* Conversation types */
export type ConversationType = "direct" | "group";

export type ConversationStatus = "active" | "archived" | "deleted";

export interface Conversation extends BaseEntity {
  type: ConversationType;
  title?: string;
  description?: string;
  lastMessage?: Message;
  lastActivityAt: string;
  unreadCount: number;
  status: ConversationStatus;
  participants: ConversationParticipant[];
  isTyping?: boolean;
  typingUsers?: string[];
}

export interface ConversationParticipant {
  userId: string;
  user: User;
  joinedAt: string;
  lastReadAt?: string;
  role?: "admin" | "member";
}

/* UI State types */
export type ViewMode = "conversations" | "contacts" | "settings";

export type ThemeMode = "light" | "dark" | "system";

export interface UIState {
  currentView: ViewMode;
  theme: ThemeMode;
  isSidebarOpen: boolean;
  selectedConversationId: string | null;
  searchQuery: string;
  loading: {
    messages: boolean;
    conversations: boolean;
    contacts: boolean;
    sending: boolean;
  };
}

/* Contact types */
export interface Contact extends User {
  isBlocked?: boolean;
  notes?: string;
  labels?: string[];
}

/* Presence types */
export type PresenceStatus = "online" | "away" | "busy" | "offline";

export interface UserPresence {
  userId: string;
  status: PresenceStatus;
  lastSeenAt: string;
  statusMessage?: string;
}

/* Database types */
export interface MessageRecord {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  body: string;
  status: MessageStatus;
  clientMessageId: string;
  createdAtMs: number;
  deliveredAtMs?: number | null;
  readAtMs?: number | null;
}

/* Worker types */
export interface WorkerMessage<T = unknown> {
  type: string;
  data: T;
  requestId?: string;
}

export interface SyncWorkerMessage extends WorkerMessage {
  type: "SYNC_MESSAGES" | "SYNC_CONVERSATIONS" | "SYNC_CONTACTS";
  data: {
    conversationId?: string;
    token: string;
    baseUrl: string;
  };
}

/* Event types for custom events */
export interface AppEvents {
  "messages:changed": { conversationId: string };
  "conversation:created": { realConversationId: string; participantId: string };
  "user:presence": { userId: string; status: PresenceStatus };
  "notification:new": { title: string; message: string };
}

/* Component prop types */
export interface BaseComponentProps {
  className?: string;
  children?: React.ReactNode;
  "data-testid"?: string;
}
