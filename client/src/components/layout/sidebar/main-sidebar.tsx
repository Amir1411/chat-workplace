import { ContactIcon, LogoutIcon } from "../../icons";

interface MainSidebarProps {
  handleContactClick: () => void;
}

export const MainSidebar = ({ handleContactClick }: MainSidebarProps) => {
  return (
    <div className="bg-gray-600 flex flex-col min-h-screen w-16">
      <div className="p-4 flex justify-center">
        <div className="w-8 h-8 bg-gray-800 rounded-full flex items-center justify-center cursor-pointer">
          U
        </div>
      </div>
      <div className="flex-1">
        <div className="flex flex-col items-center space-y-4 mt-4">
          <button
            onClick={handleContactClick}
            className="w-10 h-10 p-2 bg-gray-800 rounded-full flex items-center justify-center cursor-pointer hover:bg-gray-700 transition-colors"
          >
            <ContactIcon />
          </button>
        </div>
      </div>
      <div className="flex justify-center p-4 border-t border-gray-700 cursor-pointer">
        <LogoutIcon />
      </div>
    </div>
  );
};
