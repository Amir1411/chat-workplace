export const formatTime = (date: string) => {
  return new Date(date).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const getUserStatus = (
  lastSeenAt: string | null,
  isOnline?: boolean,
): { text: string; isOnline: boolean } => {
  // If we have real-time online status, use it
  if (isOnline === true) {
    return { text: "Online", isOnline: true };
  }

  if (!lastSeenAt) {
    return { text: "Offline", isOnline: false };
  }

  const lastSeenDate = new Date(lastSeenAt);
  const now = new Date();
  const diffInMinutes = Math.floor(
    (now.getTime() - lastSeenDate.getTime()) / (1000 * 60),
  );

  // Show relative time for recent activity
  if (diffInMinutes < 60) {
    return { text: `Last seen ${diffInMinutes}m ago`, isOnline: false };
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return { text: `Last seen ${diffInHours}h ago`, isOnline: false };
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return { text: `Last seen ${diffInDays}d ago`, isOnline: false };
  }

  // For older dates, show formatted date
  return {
    text: `Last seen ${lastSeenDate.toLocaleDateString()}`,
    isOnline: false,
  };
};
