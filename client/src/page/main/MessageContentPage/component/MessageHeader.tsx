import { useState, useEffect } from "react";
import { SearchIcon } from "../../../../components/icons";
import { Avatar } from "../../../../components/ui";
import type { ConversationListRecord } from "../../../../core/db/indexedDb";
import { getUserStatus } from "../../../../core/utils";
import { usePresence } from "../../../../context/presence";

interface MessageHeaderProps {
  selectedConversation: ConversationListRecord | null;
}

export const MessageHeader = (props: MessageHeaderProps) => {
  const { selectedConversation } = props;
  const { isUserOnline, getUserLastSeen, requestPresenceStatus } =
    usePresence();

  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);

  const otherUserId = selectedConversation?.otherUser?.id;

  // Request presence status when conversation changes
  useEffect(() => {
    if (otherUserId) {
      requestPresenceStatus([otherUserId]);
    }
  }, [otherUserId, requestPresenceStatus]);

  const isOnline = otherUserId ? isUserOnline(otherUserId) : false;
  const realtimeLastSeen = otherUserId ? getUserLastSeen(otherUserId) : null;

  const status = getUserStatus(
    realtimeLastSeen || selectedConversation?.otherUser?.lastSeenAt || null,
    isOnline,
  );

  return (
    <div className="p-4 bg-gray-700 border-b border-gray-700">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Avatar
            userId={selectedConversation?.otherUser?.id || ""}
            name={selectedConversation?.otherUser?.name || ""}
          />
          <div>
            <h3 className="font-semibold">
              {selectedConversation?.otherUser?.name || ""}
            </h3>
            <p
              className={`text-sm ${status.isOnline ? "text-green-400" : "text-gray-300"}`}
            >
              {status.text}
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="flex items-center space-x-2">
          <button
            className="text-white p-2 rounded-lg hover:bg-gray-500 transition-colors cursor-pointer"
            title="Search Messages"
            onClick={() => setShowSearch(!showSearch)}
          >
            <div className="w-5 h-5">
              <SearchIcon />
            </div>
          </button>
        </div>
      </div>
      {showSearch && (
        <div className="mt-5">
          <input
            type="text"
            placeholder="Search messages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-600 text-white rounded px-3 py-2 text-sm placeholder-gray-300 border border-gray-500 focus:border-blue-400 focus:outline-none"
          />
        </div>
      )}
    </div>
  );
};
