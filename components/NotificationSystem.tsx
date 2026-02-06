import { useState, useEffect, useCallback } from "react";
import {
  X,
  AlertCircle,
  AlertTriangle,
  Info,
  RefreshCw,
  Settings,
} from "lucide-react";
import { useTranslation } from "../App";

// Message types
type MessageType = "error" | "warning" | "info";

// Message state
interface Message {
  id: string;
  message: string;
  type: MessageType;
  position: "top" | "bottom" | "center";
  closable: boolean;
  duration: number;
}

// Notification state
interface NotificationState {
  id: string;
  title: string;
  message: string;
  closable: boolean;
  actions?: Array<{ label: string; onClick: () => void }>;
}

// Retry prompt state
interface RetryPromptState {
  id: string;
  message: string;
  onRetry: () => Promise<void>;
  maxRetries: number;
  retryDelay: number;
  showProgress: boolean;
  currentRetry: number;
  isRetrying: boolean;
  retryFailed: boolean;
}

// NotificationSystem component
export function NotificationSystem() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [notifications, setNotifications] = useState<NotificationState[]>([]);
  const [retryPrompts, setRetryPrompts] = useState<RetryPromptState[]>([]);

  const MAX_MESSAGES = 3;
  const MAX_NOTIFICATIONS = 3;
  const MAX_RETRY_PROMPTS = 3;

  // Handle message events
  useEffect(() => {
    const handleMessage = (event: Event) => {
      const customEvent = event as CustomEvent;
      const { id, message, type, options } = customEvent.detail;

      const newMessage: Message = {
        id,
        message,
        type,
        position: options?.position || "top",
        closable: options?.closable ?? true,
        duration: options?.duration ?? 5000,
      };

      setMessages((prev) => {
        const updated = [...prev, newMessage];
        // If exceeds limit, remove oldest messages
        if (updated.length > MAX_MESSAGES) {
          return updated.slice(updated.length - MAX_MESSAGES);
        }
        return updated;
      });
    };

    const handleHideMessage = (event: Event) => {
      const customEvent = event as CustomEvent;
      const { id } = customEvent.detail;
      setMessages((prev) => prev.filter((m) => m.id !== id));
    };

    window.addEventListener("notification:message", handleMessage);
    window.addEventListener("notification:hide-message", handleHideMessage);

    return () => {
      window.removeEventListener("notification:message", handleMessage);
      window.removeEventListener(
        "notification:hide-message",
        handleHideMessage,
      );
    };
  }, []);

  // Handle notification events
  useEffect(() => {
    const handleNotification = (event: Event) => {
      const customEvent = event as CustomEvent;
      const { id, title, message, options } = customEvent.detail;

      const newNotification: NotificationState = {
        id,
        title,
        message,
        closable: options?.closable ?? true,
        actions: options?.actions,
      };

      setNotifications((prev) => {
        const updated = [...prev, newNotification];
        // If exceeds limit, remove oldest notifications
        if (updated.length > MAX_NOTIFICATIONS) {
          return updated.slice(updated.length - MAX_NOTIFICATIONS);
        }
        return updated;
      });
    };

    const handleHideNotification = (event: Event) => {
      const customEvent = event as CustomEvent;
      const { id } = customEvent.detail;
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    };

    window.addEventListener("notification:notify", handleNotification);
    window.addEventListener(
      "notification:hide-notification",
      handleHideNotification,
    );

    return () => {
      window.removeEventListener("notification:notify", handleNotification);
      window.removeEventListener(
        "notification:hide-notification",
        handleHideNotification,
      );
    };
  }, []);

  // Handle retry prompt events
  useEffect(() => {
    const handleRetry = (event: Event) => {
      const customEvent = event as CustomEvent;
      const { id, message, onRetry, options } = customEvent.detail;

      const newRetryPrompt: RetryPromptState = {
        id,
        message,
        onRetry,
        maxRetries: options?.maxRetries ?? 3,
        retryDelay: options?.retryDelay ?? 1000,
        showProgress: options?.showProgress ?? true,
        currentRetry: 0,
        isRetrying: false,
        retryFailed: false,
      };

      setRetryPrompts((prev) => {
        const updated = [...prev, newRetryPrompt];
        // If exceeds limit, remove oldest retry prompts
        if (updated.length > MAX_RETRY_PROMPTS) {
          return updated.slice(updated.length - MAX_RETRY_PROMPTS);
        }
        return updated;
      });
    };

    window.addEventListener("notification:retry", handleRetry);

    return () => {
      window.removeEventListener("notification:retry", handleRetry);
    };
  }, []);

  // Remove message
  const removeMessage = useCallback((id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }, []);

  // Remove notification
  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Remove retry prompt
  const removeRetryPrompt = useCallback((id: string) => {
    setRetryPrompts((prev) => prev.filter((r) => r.id !== id));
  }, []);

  // Handle retry action with exponential backoff
  const handleRetry = useCallback(
    async (id: string) => {
      const prompt = retryPrompts.find((p) => p.id === id);
      if (!prompt) return;

      // Check if max retries reached
      if (prompt.currentRetry >= prompt.maxRetries) {
        setRetryPrompts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, retryFailed: true } : p)),
        );
        return;
      }

      // Mark as retrying
      setRetryPrompts((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, isRetrying: true, currentRetry: p.currentRetry + 1 }
            : p,
        ),
      );

      try {
        // Calculate exponential backoff delay
        const delay = prompt.retryDelay * Math.pow(2, prompt.currentRetry);

        // Wait for the backoff delay
        await new Promise((resolve) => setTimeout(resolve, delay));

        // Execute retry callback
        await prompt.onRetry();

        // Retry succeeded - remove the prompt
        removeRetryPrompt(id);
      } catch (error) {
        console.error("Retry failed:", error);

        // Update retry state
        setRetryPrompts((prev) =>
          prev.map((p) => {
            if (p.id === id) {
              const newRetryCount = p.currentRetry;

              // Check if we've exhausted all retries
              if (newRetryCount >= p.maxRetries) {
                return { ...p, isRetrying: false, retryFailed: true };
              }

              return { ...p, isRetrying: false };
            }
            return p;
          }),
        );
      }
    },
    [retryPrompts, removeRetryPrompt],
  );

  return (
    <>
      {/* Messages */}
      <MessageContainer messages={messages} onRemove={removeMessage} />

      {/* Notifications */}
      <NotificationContainer
        notifications={notifications}
        onRemove={removeNotification}
      />

      {/* Retry Prompts */}
      <RetryPromptContainer
        retryPrompts={retryPrompts}
        onRetry={handleRetry}
        onRemove={removeRetryPrompt}
      />
    </>
  );
}

// Message Container
interface MessageContainerProps {
  messages: Message[];
  onRemove: (id: string) => void;
}

function MessageContainer({ messages, onRemove }: MessageContainerProps) {
  const topMessages = messages.filter((m) => m.position === "top");
  const bottomMessages = messages.filter((m) => m.position === "bottom");
  const centerMessages = messages.filter((m) => m.position === "center");

  return (
    <>
      {/* Top messages */}
      {topMessages.length > 0 && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 flex flex-col gap-2 max-w-md w-full px-4">
          {topMessages.map((message) => (
            <MessageItem message={message} onRemove={onRemove} />
          ))}
        </div>
      )}

      {/* Bottom messages */}
      {bottomMessages.length > 0 && (
        <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50 flex flex-col gap-2 max-w-md w-full px-4">
          {bottomMessages.map((message) => (
            <MessageItem message={message} onRemove={onRemove} />
          ))}
        </div>
      )}

      {/* Center messages */}
      {centerMessages.length > 0 && (
        <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 flex flex-col gap-2 max-w-md w-full px-4">
          {centerMessages.map((message) => (
            <MessageItem message={message} onRemove={onRemove} />
          ))}
        </div>
      )}
    </>
  );
}

// Message Item
interface MessageItemProps {
  message: Message;
  onRemove: (id: string) => void;
}

function MessageItem({ message, onRemove }: MessageItemProps) {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (message.duration > 0) {
      const timer = setTimeout(() => {
        setIsExiting(true);
        setTimeout(() => onRemove(message.id), 200);
      }, message.duration);

      return () => clearTimeout(timer);
    }
  }, [message.id, message.duration, onRemove]);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => onRemove(message.id), 200);
  };

  const getIcon = () => {
    switch (message.type) {
      case "error":
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      case "warning":
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case "info":
        return <Info className="w-5 h-5 text-blue-500" />;
    }
  };

  const getBackgroundColor = () => {
    switch (message.type) {
      case "error":
        return "bg-white dark:bg-[#1a1a1a] border-gray-300 dark:border-gray-700";
      case "warning":
        return "bg-white dark:bg-[#1a1a1a] border-gray-200 dark:border-gray-600";
      case "info":
        return "bg-white dark:bg-[#1a1a1a] border-gray-200 dark:border-gray-700";
    }
  };

  return (
    <div
      className={`flex items-start gap-3 p-4 rounded-lg border shadow-lg ${isExiting ? "animate-fade-out" : "animate-fade-in"} ${getBackgroundColor()}`}
      role="alert"
    >
      <div className="flex-shrink-0 mt-0.5">{getIcon()}</div>
      <div className="flex-1 text-sm text-gray-900 dark:text-gray-100">
        {message.message}
      </div>
      {message.closable && (
        <button
          onClick={handleClose}
          className="flex-shrink-0 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          aria-label="Close message"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

// Notification Container
interface NotificationContainerProps {
  notifications: NotificationState[];
  onRemove: (id: string) => void;
}

function NotificationContainer({
  notifications,
  onRemove,
}: NotificationContainerProps) {
  if (notifications.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-3 max-w-sm">
      {notifications.map((notification) => (
        <NotificationItem notification={notification} onRemove={onRemove} />
      ))}
    </div>
  );
}

// Notification Item
interface NotificationItemProps {
  notification: NotificationState;
  onRemove: (id: string) => void;
}

function NotificationItem({ notification, onRemove }: NotificationItemProps) {
  const [isExiting, setIsExiting] = useState(false);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => onRemove(notification.id), 200);
  };

  const handleActionClick = (action: {
    label: string;
    onClick: () => void;
  }) => {
    action.onClick();
    setIsExiting(true);
    setTimeout(() => onRemove(notification.id), 200);
  };

  return (
    <div
      className={`bg-white dark:bg-[#1a1a1a] border border-gray-300 dark:border-gray-700 rounded-lg shadow-lg p-4 ${isExiting ? "animate-fade-out" : "animate-fade-in"}`}
      role="alert"
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-gray-900 dark:text-white" />
          <h3 className="font-semibold text-gray-900 dark:text-white">
            {notification.title}
          </h3>
        </div>
        {notification.closable && (
          <button
            onClick={handleClose}
            className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            aria-label="Close notification"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
        {notification.message}
      </p>
      {notification.actions && notification.actions.length > 0 && (
        <div className="flex gap-2">
          {notification.actions.map((action, index) => (
            <button
              key={index}
              onClick={() => handleActionClick(action)}
              className="flex items-center gap-1 px-3 py-1.5 text-sm bg-gray-900 dark:bg-white text-white dark:text-black rounded hover:bg-gray-700 dark:hover:bg-gray-200 transition-colors"
            >
              <Settings className="w-4 h-4" />
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Retry Prompt Container
interface RetryPromptContainerProps {
  retryPrompts: RetryPromptState[];
  onRetry: (id: string) => Promise<void>;
  onRemove: (id: string) => void;
}

function RetryPromptContainer({
  retryPrompts,
  onRetry,
  onRemove,
}: RetryPromptContainerProps) {
  if (retryPrompts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-3 max-w-sm">
      {retryPrompts.map((prompt) => (
        <RetryPromptItem
          prompt={prompt}
          onRetry={onRetry}
          onRemove={onRemove}
        />
      ))}
    </div>
  );
}

// Retry Prompt Item
interface RetryPromptItemProps {
  prompt: RetryPromptState;
  onRetry: (id: string) => Promise<void>;
  onRemove: (id: string) => void;
}

function RetryPromptItem({ prompt, onRetry, onRemove }: RetryPromptItemProps) {
  const { t } = useTranslation();
  const [isExiting, setIsExiting] = useState(false);
  const canRetry =
    prompt.currentRetry < prompt.maxRetries && !prompt.retryFailed;
  const allRetriesExhausted =
    prompt.currentRetry >= prompt.maxRetries || prompt.retryFailed;

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => onRemove(prompt.id), 200);
  };

  return (
    <div
      className={`bg-white dark:bg-[#1a1a1a] border border-gray-300 dark:border-gray-700 rounded-lg shadow-lg p-4 ${isExiting ? "animate-fade-out" : "animate-fade-in"}`}
      role="alert"
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-gray-900 dark:text-white" />
          <h3 className="font-semibold text-gray-900 dark:text-white">
            {t("notificationOperationFailed")}
          </h3>
        </div>
        <button
          onClick={handleClose}
          className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          aria-label="Close retry prompt"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
        {prompt.message}
      </p>
      {prompt.showProgress && (
        <div className="mb-3">
          <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
            <span>{t("notificationRetryCount")}</span>
            <span>
              {prompt.currentRetry} / {prompt.maxRetries}
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all duration-300 ${
                allRetriesExhausted
                  ? "bg-gray-900 dark:bg-gray-100"
                  : "bg-gray-600 dark:bg-gray-400"
              }`}
              style={{
                width: `${(prompt.currentRetry / prompt.maxRetries) * 100}%`,
              }}
            />
          </div>
        </div>
      )}
      <div className="flex gap-2">
        {canRetry ? (
          <button
            onClick={() => onRetry(prompt.id)}
            disabled={prompt.isRetrying}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-gray-900 dark:bg-white text-white dark:text-black rounded hover:bg-gray-700 dark:hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw
              className={`w-4 h-4 ${prompt.isRetrying ? "animate-spin" : ""}`}
            />
            {prompt.isRetrying
              ? t("notificationRetrying")
              : t("notificationRetryButton")}
          </button>
        ) : allRetriesExhausted ? (
          <div className="text-sm text-gray-900 dark:text-gray-100 font-medium">
            {t("notificationMaxRetriesReached")}
          </div>
        ) : null}
      </div>
    </div>
  );
}
