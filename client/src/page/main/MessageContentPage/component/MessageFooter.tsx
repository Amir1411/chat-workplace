import { useMessageContent } from "../../../../hooks/useMessageContent";

export const MessageFooter = () => {
  const { messageText, handleSetMessage, sendMessage } = useMessageContent();

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="p-4 bg-gray-700 border-t border-gray-600">
      <div className="flex items-end space-x-3">
        <div className="flex-1">
          <textarea
            // ref={textareaRef}
            value={messageText}
            onChange={(e) => handleSetMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="w-full bg-gray-600 text-white rounded-lg px-4 py-2 placeholder-gray-300 resize-none min-h-10 max-h-32 focus:outline-none focus:ring-2 focus:ring-blue-500"
            rows={1}
            // disabled={!isConnected || isSending}
          />
        </div>
      </div>
    </div>
  );
};
