import { useMessageContent } from "../../../../../hooks/useMessageContent";
import { VirtualizedMessageList } from "./VirtualizedMessageList";

export const MessageBody = () => {
  const { messages } = useMessageContent();

  return (
    <div className="flex-1 flex flex-col h-0">
      {messages.length === 0 ? (
        <div className="flex items-center justify-center h-full">
          <p className="text-gray-500 text-center">
            No messages yet. Send a message to start the conversation!
          </p>
        </div>
      ) : (
        <VirtualizedMessageList />
      )}
    </div>
  );
};
