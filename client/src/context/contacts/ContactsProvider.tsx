import { useCallback, useEffect, useState } from "react";
import { ContactsContext, type Contact } from "./ContactsContext";
import { http } from "../../core/http/httpClient";
import { useConversation } from "../../hooks/useConversation";

interface ContactsProviderProps {
  children: React.ReactNode;
}

export const ContactsProvider = ({ children }: ContactsProviderProps) => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const { conversations } = useConversation();

  const loadContacts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await http<{ contacts: Contact[] }>("/chat/contacts");
      if (response.contacts) {
        setContacts(response.contacts);
      }
    } catch (error) {
      console.error("Failed to load contacts:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const selectContact = useCallback(
    (contactId: string) => {
      // Find the selected contact
      const selectedContact = contacts.find((c) => c.id === contactId);
      if (!selectedContact) {
        console.error("Contact not found:", contactId);
        return;
      }

      // Check if there's already a conversation with this contact
      const existingConversation = conversations.find(
        (conv) => conv.otherUser?.id === contactId,
      );

      if (existingConversation) {
        // If conversation exists, emit event to select it directly
        window.dispatchEvent(
          new CustomEvent("existingConversationSelected", {
            detail: { conversation: existingConversation },
          }),
        );
        return;
      }

      // Create a temporary conversation-like object for new conversations
      const tempConversation = {
        conversationId: null, // No real conversation yet
        otherUser: {
          id: selectedContact.id,
          name: selectedContact.name,
          email: selectedContact.email,
          avatarUrl: selectedContact.avatarUrl,
          lastSeenAt: selectedContact.lastSeenAt,
        },
        lastMessageId: null,
        lastMessageAtMs: null,
        updatedAtMs: Date.now(),
        unreadCount: 0,
        lastReadMessageId: null,
        lastReadAtMs: null,
      };

      // Emit event to show the chat interface
      window.dispatchEvent(
        new CustomEvent("contactSelected", {
          detail: { conversation: tempConversation },
        }),
      );
    },
    [contacts, conversations],
  );

  const refreshContacts = useCallback(() => {
    loadContacts();
  }, [loadContacts]);

  return (
    <ContactsContext.Provider
      value={{
        contacts,
        loading,
        selectContact,
        refreshContacts,
      }}
    >
      {children}
    </ContactsContext.Provider>
  );
};
