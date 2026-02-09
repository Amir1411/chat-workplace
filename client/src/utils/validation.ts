import type {
  Conversation,
  Message,
  User,
  LoginCredentials,
  RegisterCredentials,
} from "../types";
import type { ConversationListRecord } from "../core/db/indexedDb";

/* Conversation validation utilities */
export const ConversationValidation = {
  /**
   * Check if a conversation is new (not yet created on server)
   * @param conversation - The conversation to check
   * @returns True if the conversation is new
   */
  isNewConversation(
    conversation: ConversationListRecord | Conversation | null,
  ): boolean {
    if (!conversation) {
      return false;
    }

    // For ConversationListRecord, check if conversationId is null
    if ("conversationId" in conversation) {
      return conversation.conversationId === null;
    }

    // For Conversation, check if id is a temporary ID
    return conversation.id.startsWith("temp-");
  },

  /**
   * Check if a conversation is valid and has required data
   * @param conversation - The conversation to validate
   * @returns True if the conversation is valid
   */
  hasValidConversation(
    conversation: ConversationListRecord | Conversation | null,
  ): boolean {
    if (!conversation) {
      return false;
    }

    // For ConversationListRecord
    if ("conversationId" in conversation) {
      return !!(conversation.conversationId && conversation.otherUser?.id);
    }

    // For Conversation
    return !!(conversation.id && conversation.participants?.length > 0);
  },

  /**
   * Get conversation ID with fallback
   * @param conversation - The conversation
   * @param fallback - Fallback value if no ID exists
   * @returns Conversation ID or fallback
   */
  getConversationId(
    conversation: ConversationListRecord | Conversation | null,
    fallback?: string,
  ): string | null {
    if (!conversation) {
      return fallback || null;
    }

    // For ConversationListRecord
    if ("conversationId" in conversation) {
      return conversation.conversationId || fallback || null;
    }

    // For Conversation
    return conversation.id || fallback || null;
  },

  /**
   * Check if conversation has unread messages
   * @param conversation - The conversation to check
   * @returns True if there are unread messages
   */
  hasUnreadMessages(
    conversation: ConversationListRecord | Conversation,
  ): boolean {
    return (conversation.unreadCount || 0) > 0;
  },
};

/* Message validation utilities */
export const MessageValidation = {
  /**
   * Validate message content before sending
   * @param content - Message content to validate
   * @returns Validation result
   */
  validateMessageContent(content: string): {
    isValid: boolean;
    error?: string;
  } {
    if (!content || typeof content !== "string") {
      return { isValid: false, error: "Message content is required" };
    }

    const trimmed = content.trim();

    if (trimmed.length === 0) {
      return { isValid: false, error: "Message cannot be empty" };
    }

    if (trimmed.length > 5000) {
      return {
        isValid: false,
        error: "Message is too long (max 5000 characters)",
      };
    }

    return { isValid: true };
  },

  /**
   * Check if a message is from the current user
   * @param message - The message to check
   * @param currentUserId - Current user's ID
   * @returns True if message is from current user
   */
  isOwnMessage(message: Message, currentUserId: string): boolean {
    return message.senderId === currentUserId;
  },

  /**
   * Check if a message is pending (not yet sent)
   * @param message - The message to check
   * @returns True if message is pending
   */
  isPendingMessage(message: Message): boolean {
    return message.status === "pending" || message.id.startsWith("tmp:");
  },

  /**
   * Check if a message can be edited
   * @param message - The message to check
   * @param currentUserId - Current user's ID
   * @returns True if message can be edited
   */
  canEditMessage(message: Message, currentUserId: string): boolean {
    return (
      this.isOwnMessage(message, currentUserId) &&
      message.status !== "pending" &&
      message.type === "text" &&
      !message.replyToMessageId
    );
  },

  /**
   * Check if a message can be deleted
   * @param message - The message to check
   * @param currentUserId - Current user's ID
   * @returns True if message can be deleted
   */
  canDeleteMessage(message: Message, currentUserId: string): boolean {
    return (
      this.isOwnMessage(message, currentUserId) && message.status !== "pending"
    );
  },
};

/* User validation utilities */
export const UserValidation = {
  /**
   * Check if user data is valid
   * @param user - User to validate
   * @returns True if user is valid
   */
  isValidUser(user: User | null | undefined): user is User {
    return !!(user && user.id && user.name && user.email);
  },

  /**
   * Check if user is online
   * @param user - User to check
   * @returns True if user is online
   */
  isUserOnline(user: User): boolean {
    return user.isOnline === true;
  },

  /**
   * Validate email format
   * @param email - Email to validate
   * @returns True if email is valid
   */
  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  /**
   * Validate password strength
   * @param password - Password to validate
   * @returns Validation result with score and feedback
   */
  validatePassword(password: string): {
    isValid: boolean;
    score: number;
    feedback: string[];
  } {
    const feedback: string[] = [];
    let score = 0;

    if (password.length < 8) {
      feedback.push("Password must be at least 8 characters long");
    } else {
      score += 1;
    }

    if (!/[a-z]/.test(password)) {
      feedback.push("Password must contain lowercase letters");
    } else {
      score += 1;
    }

    if (!/[A-Z]/.test(password)) {
      feedback.push("Password must contain uppercase letters");
    } else {
      score += 1;
    }

    if (!/[0-9]/.test(password)) {
      feedback.push("Password must contain numbers");
    } else {
      score += 1;
    }

    if (!/[^a-zA-Z0-9]/.test(password)) {
      feedback.push("Password must contain special characters");
    } else {
      score += 1;
    }

    return {
      isValid: feedback.length === 0,
      score,
      feedback,
    };
  },
};

/* Authentication validation utilities */
export const AuthValidation = {
  /**
   * Validate login credentials
   * @param credentials - Login credentials to validate
   * @returns Validation result
   */
  validateLoginCredentials(credentials: LoginCredentials): {
    isValid: boolean;
    errors: Partial<LoginCredentials>;
  } {
    const errors: Partial<LoginCredentials> = {};

    if (!credentials.email) {
      errors.email = "Email is required";
    } else if (!UserValidation.isValidEmail(credentials.email)) {
      errors.email = "Please enter a valid email address";
    }

    if (!credentials.password) {
      errors.password = "Password is required";
    } else if (credentials.password.length < 6) {
      errors.password = "Password must be at least 6 characters long";
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  },

  /**
   * Validate registration credentials
   * @param credentials - Registration credentials to validate
   * @returns Validation result
   */
  validateRegisterCredentials(credentials: RegisterCredentials): {
    isValid: boolean;
    errors: Partial<RegisterCredentials>;
  } {
    const errors: Partial<RegisterCredentials> = {};

    if (!credentials.name) {
      errors.name = "Name is required";
    } else if (credentials.name.length < 2) {
      errors.name = "Name must be at least 2 characters long";
    } else if (credentials.name.length > 50) {
      errors.name = "Name must be less than 50 characters";
    }

    if (!credentials.email) {
      errors.email = "Email is required";
    } else if (!UserValidation.isValidEmail(credentials.email)) {
      errors.email = "Please enter a valid email address";
    }

    if (!credentials.password) {
      errors.password = "Password is required";
    } else {
      const passwordValidation = UserValidation.validatePassword(
        credentials.password,
      );
      if (!passwordValidation.isValid) {
        errors.password = passwordValidation.feedback[0];
      }
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  },

  /**
   * Check if auth session is valid and not expired
   * @param session - Auth session to check
   * @returns True if session is valid
   */
  isValidSession(session: unknown): boolean {
    if (!session || typeof session !== "object" || session === null) {
      return false;
    }

    const authSession = session as Record<string, unknown>;

    if (!authSession.token || !authSession.user || !authSession.expiresAt) {
      return false;
    }

    if (typeof authSession.expiresAt !== "string") {
      return false;
    }

    const expirationTime = new Date(authSession.expiresAt).getTime();
    const currentTime = Date.now();

    return expirationTime > currentTime;
  },
};
