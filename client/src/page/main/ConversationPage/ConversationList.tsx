import { useConversation } from "../../../hooks/useConversation";
import { Avatar } from "../../../components/ui";
import { useAppData } from "../../../hooks/useAppData";
import { useCallback, useEffect } from "react";
import type { ConversationListRecord } from "../../../core/db/indexedDb";
import { usePresence } from "../../../context/presence";

export const ConversationList = () => {
  const { conversations } = useConversation();
  const { selectedConversation, handleSelectConversation } = useAppData();
  const { isUserOnline, requestPresenceStatus } = usePresence();

  // Request presence status for all users in conversations
  useEffect(() => {
    if (conversations && conversations.length > 0) {
      const userIds = conversations
        .map((conv) => conv.otherUser?.id)
        .filter(Boolean) as string[];

      if (userIds.length > 0) {
        requestPresenceStatus(userIds);
      }
    }
  }, [conversations, requestPresenceStatus]);

  const onSelectConversation = useCallback(
    (conversation: ConversationListRecord) => {
      handleSelectConversation(conversation);
    },
    [handleSelectConversation],
  );

  if (conversations?.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500">No contacts available</div>
    );
  }

  return (
    <div className="space-y-1 bg-gray-600">
      {conversations &&
        conversations.map((conversation) => {
          const isSelected =
            selectedConversation?.conversationId ===
            conversation.conversationId;

          const isOnline = conversation.otherUser?.id
            ? isUserOnline(conversation.otherUser.id)
            : false;

          return (
            <div
              key={conversation.conversationId}
              onClick={() => onSelectConversation(conversation)}
              className={`p-4 cursor-pointer transition-colors border-b border-gray-700 hover:bg-gray-700 ${
                isSelected ? "bg-gray-700" : ""
              }`}
            >
              <div className="flex items-center space-x-3">
                {/* Avatar */}
                <div className="relative">
                  {conversation && conversation.otherUser && (
                    <Avatar
                      userId={conversation.otherUser.id}
                      name={conversation.otherUser.name}
                    />
                  )}
                  <div
                    className={`absolute -bottom-1 -right-1 w-4 h-4 ${
                      isOnline ? "bg-green-500" : "bg-gray-500"
                    } rounded-full border-2 border-gray-800 shadow-md`}
                  ></div>
                </div>

                {/* User info */}
                <div className="flex-1 min-w-0 text-white">
                  <div className="flex justify-between items-start mb-1">
                    <h3 className="font-semibold truncate">
                      {conversation.otherUser?.name}
                    </h3>
                  </div>

                  <div className="text-sm text-gray-300 truncate">
                    {conversation.lastMessage
                      ? conversation.lastMessage
                      : conversation.lastMessageAtMs
                        ? new Date(
                            conversation.lastMessageAtMs,
                          ).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "No messages yet"}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
    </div>
  );
};
