import { useVirtualizer } from "@tanstack/react-virtual";
import { useCallback, useEffect, useRef } from "react";
import { formatTime } from "../../../../../core/utils";
import { useMessageContent } from "../../../../../hooks/useMessageContent";
import { useUser } from "../../../../../hooks/useUser";
import { useAppData } from "../../../../../hooks/useAppData";
import type { MessageDTO } from "../../../../../core/db/messagesRepo";

const OVERSCAN = 5;

const MessageItem = ({
  message,
  currentUserId,
}: {
  message: MessageDTO;
  currentUserId: string;
}) => {
  const mine = message.senderId === currentUserId;

  const highlightText = (text: string, query?: string) => {
    if (!query) return text;

    const regex = new RegExp(`(${query})`, "gi");
    const parts = text.split(regex);

    return parts.map((part, index) =>
      regex.test(part) ? (
        <mark key={index} className="bg-yellow-300 text-black px-1 rounded">
          {part}
        </mark>
      ) : (
        <span key={index}>{part}</span>
      ),
    );
  };

  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"} mb-4 px-4`}>
      <div
        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg transition-all ${
          mine
            ? "bg-blue-600 text-white rounded-br-none"
            : "bg-gray-700 text-white rounded-bl-none"
        }`}
      >
        <div className="wrap-break-word whitespace-pre-wrap">
          {highlightText(message.body)}
        </div>
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs opacity-70">
            {formatTime(message.createdAt)}
          </span>
          {mine && (
            <span className="text-xs opacity-70 ml-2">
              {message.status === "sent" && "✓"}
              {message.status === "delivered" && "✓✓"}
              {message.status === "read" && (
                <span className="text-blue-300">✓✓</span>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export const VirtualizedMessageList = () => {
  const { messages, loadMoreMessages, hasMoreMessages, isLoadingMore } =
    useMessageContent();
  const { currentUser } = useUser();
  const { selectedConversation } = useAppData();
  const parentRef = useRef<HTMLDivElement>(null);
  const previousConversationId = useRef<string | null>(null);

  const rowVirtualizer = useVirtualizer({
    count: (hasMoreMessages ? 1 : 0) + messages.length,
    getScrollElement: () => parentRef.current,
    estimateSize: useCallback(
      (index) => {
        // Dynamic estimation based on message content
        const messageIndex = hasMoreMessages ? index - 1 : index;
        const message = messages[messageIndex];

        if (!message) return 80; // Default for loader

        // Estimate based on message length
        const baseHeight = 60; // Base height for message bubble
        const textLength = message.body.length;
        const estimatedLines = Math.max(1, Math.ceil(textLength / 50)); // ~50 chars per line
        const lineHeight = 20;

        return baseHeight + estimatedLines * lineHeight;
      },
      [messages, hasMoreMessages],
    ),
    overscan: OVERSCAN,
  });

  // Auto-scroll to bottom when conversation changes
  useEffect(() => {
    const conversationChanged =
      selectedConversation?.conversationId !== previousConversationId.current;

    if (conversationChanged && messages.length > 0) {
      const lastMessageIndex = (hasMoreMessages ? 1 : 0) + messages.length - 1;
      setTimeout(() => {
        rowVirtualizer.scrollToIndex(lastMessageIndex, {
          align: "end",
          behavior: "auto",
        });
      }, 50);
      previousConversationId.current =
        selectedConversation?.conversationId || null;
    }
  }, [
    selectedConversation?.conversationId,
    messages.length,
    rowVirtualizer,
    hasMoreMessages,
  ]);

  // Load more messages when scrolling to top
  const handleScroll = useCallback(
    async (e: React.UIEvent<HTMLDivElement>) => {
      const target = e.target as HTMLDivElement;
      const scrollTop = target.scrollTop;

      // Dynamic threshold: roughly 1 message height worth of space
      const LOAD_MORE_THRESHOLD = 80; // Average message height

      if (
        scrollTop < LOAD_MORE_THRESHOLD &&
        hasMoreMessages &&
        !isLoadingMore
      ) {
        await loadMoreMessages();
      }
    },
    [hasMoreMessages, isLoadingMore, loadMoreMessages],
  );

  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-500 text-center">
          No messages yet. Send a message to start the conversation!
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-0 pt-3">
      <div
        ref={parentRef}
        className="flex-1 overflow-auto"
        onScroll={handleScroll}
      >
        <div
          style={{
            height: `${rowVirtualizer.getTotalSize()}px`,
            width: "100%",
            position: "relative",
          }}
        >
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const isLoaderRow = hasMoreMessages && virtualRow.index === 0;

            if (isLoaderRow) {
              return (
                <div
                  key="loader"
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                >
                  <div className="flex items-center justify-center h-full">
                    {isLoadingMore ? (
                      <div className="flex items-center space-x-2 text-gray-500">
                        <div className="w-4 h-4 border-2 border-gray-500 border-t-transparent rounded-full animate-spin"></div>
                        <span>Loading more messages...</span>
                      </div>
                    ) : (
                      <button
                        onClick={loadMoreMessages}
                        className="text-blue-500 hover:text-blue-400 text-sm"
                      >
                        Load more messages
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            // Calculate the actual message index
            const messageIndex = hasMoreMessages
              ? virtualRow.index - 1
              : virtualRow.index;
            const message = messages[messageIndex];

            if (!message) return null;

            return (
              <div
                key={message.id}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
              >
                <MessageItem
                  message={message}
                  currentUserId={currentUser?.id || ""}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
