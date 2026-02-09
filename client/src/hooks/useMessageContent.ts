import { useContext } from "react";
import { MessageContentContext } from "../context/messageContent";

export const useMessageContent = () => {
  const messageContentContext = useContext(MessageContentContext);

  if (!messageContentContext) {
    throw new Error(
      "useMessageContent must be used within a MessageContentProvider",
    );
  }

  return messageContentContext;
};
