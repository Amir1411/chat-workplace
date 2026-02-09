import { CloseIcon } from "../../../components/icons";
import { ContactsList } from "./ContactsList";

interface ContactsPageProps {
  handleCloseClick: () => void;
}

export const ContactsPage = ({ handleCloseClick }: ContactsPageProps) => {
  return (
    <div className="absolute top-0 left-0 right-0  bottom-0 bg-gray-700 overflow-hidden">
      <div className="flex flex-col h-full">
        <div className="p-4 border-b border-gray-600">
          <div className="flex items-center gap-2">
            <button
              className="text-gray-300 hover:text-white hover:bg-gray-600 px-2 py-1 rounded-full w-10 h-10 flex items-center justify-center cursor-pointer"
              onClick={handleCloseClick}
            >
              <CloseIcon />
            </button>
            <h2 className="text-white font-medium">Contacts</h2>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          <ContactsList />
        </div>
      </div>
    </div>
  );
};
