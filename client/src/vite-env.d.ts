/// <reference types="vite/client" />

declare global {
  interface Window {
    __activeConversationId?: string;
  }
}

export {};
