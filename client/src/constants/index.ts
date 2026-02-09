export const PAGINATION = {
  MESSAGES_PAGE_SIZE: 10,
  CONTACTS_PAGE_SIZE: 20,
  MAX_MESSAGES_IN_MEMORY: 100,
} as const;

export const SOCKET_EVENTS = {
  // Message events
  MESSAGE_NEW: "message:new",
  MESSAGE_DELIVERED: "message:delivered",
  MESSAGE_READ: "message:read",

  // User presence events
  USER_ONLINE: "user:online",
  USER_OFFLINE: "user:offline",
  USER_TYPING: "user:typing",
  USER_STOP_TYPING: "user:stop-typing",

  // Connection events
  CONNECT: "connect",
  DISCONNECT: "disconnect",
  RECONNECT: "reconnect",
} as const;

export const MESSAGE_STATUS = {
  PENDING: "pending",
  SENT: "sent",
  DELIVERED: "delivered",
  READ: "read",
  FAILED: "failed",
} as const;

export const MESSAGE_PREFIXES = {
  TEMPORARY: "tmp:",
  TEMP_CONVERSATION: "temp-",
} as const;

export const WORKER_MESSAGE_TYPES = {
  MESSAGES_SYNCED: "MESSAGES_SYNCED",
  CONVERSATIONS_SYNCED: "CONVERSATIONS_SYNCED",
  CONTACTS_SYNCED: "CONTACTS_SYNCED",
} as const;

export const CUSTOM_EVENTS = {
  MESSAGES_CHANGED: "messages:changed",
  CONVERSATION_CREATED: "conversation:created",
} as const;

export const LOG_MESSAGES = {
  OFFLINE_DATA: "Offline (showing cached data)",
  SEND_VALIDATION_FAILED: "Send message failed validation:",
  SENDING_MESSAGE: "Sending message:",
  ERROR_LOADING_MESSAGES: "Error loading more messages:",
} as const;

export const DATABASE = {
  NAME: "ChatWorkplaceDB",
  VERSION: 1,
  STORES: {
    MESSAGES: "messages",
    CONVERSATIONS: "conversations",
    CONTACTS: "contacts",
    OUTBOX: "outbox",
  },
} as const;

export const API = {
  REQUEST_TIMEOUT: 30000,
  MAX_RETRY_ATTEMPTS: 3,
  BASE_RETRY_DELAY: 1000,
} as const;

export const CACHE = {
  /** How long to keep data in cache (ms) */
  TTL: 5 * 60 * 1000, // 5 minutes
  /** Maximum number of conversations to cache */
  MAX_CONVERSATIONS: 10,
  /** Maximum number of contacts to cache */
  MAX_CONTACTS: 100,
} as const;

export const WORKER = {
  /** Sync interval (ms) */
  SYNC_INTERVAL: 30000,
  MAX_SYNC_RETRIES: 3,
} as const;

export const UI = {
  TYPING_TIMEOUT: 3000,
  TOAST_DURATION: 5000,
  SEARCH_DEBOUNCE_DELAY: 300,
} as const;
