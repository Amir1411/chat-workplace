import { useContext } from "react";
import { PresenceContext } from "../context/presence/PresenceContext";

export const usePresence = () => {
  const context = useContext(PresenceContext);
  if (!context) {
    throw new Error("usePresence must be used within PresenceProvider");
  }
  return context;
};
