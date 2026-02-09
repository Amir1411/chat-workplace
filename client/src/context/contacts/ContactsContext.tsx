import { createContext } from "react";

export interface Contact {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  lastSeenAt?: string;
}

export interface ContactsContextType {
  contacts: Contact[];
  loading: boolean;
  selectContact: (contactId: string) => void;
  refreshContacts: () => void;
}

export const ContactsContext = createContext<ContactsContextType | undefined>(
  undefined,
);
