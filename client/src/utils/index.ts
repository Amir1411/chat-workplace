export * from "./validation";
export * from "./messageUtils";
export * from "./conversationUtils";

export const formatUtils = {
  /**
   * Format date to human-readable string
   * @param date - Date to format (ISO string or Date object)
   * @returns Formatted date string
   */
  formatDate(date: string | Date): string {
    const dateObj = typeof date === "string" ? new Date(date) : date;

    if (isNaN(dateObj.getTime())) {
      return "Invalid date";
    }

    const now = new Date();
    const diff = now.getTime() - dateObj.getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;

    return dateObj.toLocaleDateString();
  },

  /**
   * Format time to short string (HH:MM)
   * @param date - Date to format
   * @returns Time string
   */
  formatTime(date: string | Date): string {
    const dateObj = typeof date === "string" ? new Date(date) : date;

    if (isNaN(dateObj.getTime())) {
      return "--:--";
    }

    return dateObj.toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
    });
  },

  /**
   * Format file size to human-readable string
   * @param bytes - File size in bytes
   * @returns Formatted size string
   */
  formatFileSize(bytes: number): string {
    if (bytes === 0) return "0 Bytes";

    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  },

  /**
   * Truncate text with ellipsis
   * @param text - Text to truncate
   * @param maxLength - Maximum length
   * @returns Truncated text
   */
  truncateText(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength - 3) + "...";
  },

  /**
   * Format user's full name
   * @param firstName - First name
   * @param lastName - Last name (optional)
   * @returns Full name
   */
  formatUserName(firstName: string, lastName?: string): string {
    if (!lastName) return firstName;
    return `${firstName} ${lastName}`;
  },

  /**
   * Get initials from name
   * @param name - Full name
   * @returns Initials (max 2 characters)
   */
  getInitials(name: string): string {
    const names = name.trim().split(" ");
    if (names.length === 1) {
      return names[0].charAt(0).toUpperCase();
    }
    return (
      names[0].charAt(0) + names[names.length - 1].charAt(0)
    ).toUpperCase();
  },
};

export const storageUtils = {
  /**
   * Safely get item from localStorage
   * @param key - Storage key
   * @param defaultValue - Default value if key doesn't exist
   * @returns Stored value or default
   */
  getLocalStorage<T>(key: string, defaultValue: T): T {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch {
      return defaultValue;
    }
  },

  /**
   * Safely set item in localStorage
   * @param key - Storage key
   * @param value - Value to store
   * @returns True if successful
   */
  setLocalStorage<T>(key: string, value: T): boolean {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Remove item from localStorage
   * @param key - Storage key
   */
  removeLocalStorage(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore errors
    }
  },

  /**
   * Clear all localStorage
   */
  clearLocalStorage(): void {
    try {
      localStorage.clear();
    } catch {
      // Ignore errors
    }
  },
};

export const domUtils = {
  /**
   * Scroll element into view smoothly
   * @param element - Element to scroll to
   * @param behavior - Scroll behavior
   */
  scrollIntoView(element: Element, behavior: ScrollBehavior = "smooth"): void {
    element.scrollIntoView({
      behavior,
      block: "nearest",
      inline: "nearest",
    });
  },

  /**
   * Copy text to clipboard
   * @param text - Text to copy
   * @returns Promise that resolves when copy is successful
   */
  async copyToClipboard(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback for older browsers
      try {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
        return true;
      } catch {
        return false;
      }
    }
  },

  /**
   * Check if element is visible in viewport
   * @param element - Element to check
   * @returns True if element is visible
   */
  isElementVisible(element: Element): boolean {
    const rect = element.getBoundingClientRect();
    return (
      rect.top >= 0 &&
      rect.left >= 0 &&
      rect.bottom <= window.innerHeight &&
      rect.right <= window.innerWidth
    );
  },
};
