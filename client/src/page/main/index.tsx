import { MainHeader } from "../../components/layout/header";
import { MainSidebar } from "../../components/layout/sidebar";
import { SearchField } from "../../components/ui/search";
import { useAppData } from "../../hooks/useAppData";
import { useUser } from "../../hooks/useUser";
import { ConversationPage } from "./ConversationPage";
import { ContactsPage } from "./ContactsPage";
import { MessageContentPage } from "./MessageContentPage";

export const MainPage = () => {
  const { currentUser } = useUser();
  const { selectedConversation, currentView, setCurrentView } = useAppData();

  const handleContactClick = () => {
    setCurrentView("contacts");
  };

  const handleCloseContact = () => {
    setCurrentView("conversations");
  };

  return (
    <div className="flex h-screen">
      <MainSidebar handleContactClick={handleContactClick} />
      <div className="w-1/4 flex flex-col relative">
        <MainHeader user={currentUser} />
        <SearchField />

        <div className="flex-1 overflow-auto">
          {currentView === "conversations" ? (
            <ConversationPage />
          ) : (
            <ContactsPage handleCloseClick={handleCloseContact} />
          )}
        </div>
      </div>
      <div className="flex-1">
        {selectedConversation ? (
          <MessageContentPage />
        ) : (
          <div className="p-4 text-center text-gray-500 h-full flex items-center justify-center border-l border-gray-700">
            {currentView === "conversations"
              ? "Select a conversation to view details"
              : "Select a contact to start a conversation"}
          </div>
        )}
      </div>
    </div>
  );
};
