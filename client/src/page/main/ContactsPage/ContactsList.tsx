import { useContacts } from "../../../hooks/useContacts";

export const ContactsList = () => {
  const { contacts, loading, selectContact } = useContacts();

  if (loading) {
    return (
      <div className="p-4 text-center text-gray-500">Loading contacts...</div>
    );
  }

  if (contacts.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500">No contacts available</div>
    );
  }

  return (
    <div className="space-y-2">
      {contacts.map((contact) => (
        <div
          key={contact.id}
          onClick={() => selectContact(contact.id)}
          className="p-3 hover:bg-gray-700 cursor-pointer flex items-center space-x-3 rounded-lg transition-colors"
        >
          <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center text-white font-medium">
            {contact.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="text-white font-medium">{contact.name}</div>
            <div className="text-gray-400 text-sm">{contact.email}</div>
          </div>
        </div>
      ))}
    </div>
  );
};
