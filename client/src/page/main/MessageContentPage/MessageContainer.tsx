import { useAppData } from "../../../hooks/useAppData";
import { MessageBody } from "./component/MessageBody";
import { MessageFooter } from "./component/MessageFooter";
import { MessageHeader } from "./component/MessageHeader";

export const MessageContainer = () => {
  const { selectedConversation } = useAppData();

  if (!selectedConversation) {
    return (
      <div className="p-4 text-center text-gray-500">
        Select a conversation to view details
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full border-l border-gray-700">
      <MessageHeader selectedConversation={selectedConversation} />
      <MessageBody />
      <MessageFooter />
    </div>
  );
};
