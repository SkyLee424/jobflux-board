import { useState, useEffect, useCallback } from "react";
import {
  X,
  AlertCircle,
  AlertTriangle,
  Info,
  RefreshCw,
  Settings,
} from "lucide-react";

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
  onRetry: () => void;
  maxRetries: number;
  retryDelay: number;
  showProgress: boolean;
  currentRetry: number;
  isRetrying: boolean;
}

// NotificationSystem component
export function NotificationSystem() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [notifications, setNotifications] = useState<NotificationState[]>([]);
  const [retryPrompts, setRetryPrompts] = useState<RetryPromptState[]>([]);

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

      setMessages((prev) => [...prev, newMessage]);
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

      setNotifications((prev) => [...prev, newNotification]);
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
      };

      setRetryPrompts((prev) => [...prev, newRetryPrompt]);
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

  // Handle retry action
  const handleRetry = useCallback(
    (id: string) => {
      setRetryPrompts((prev) =>
        prev.map((prompt) => {
          if (prompt.id === id) {
            const newRetryCount = prompt.currentRetry + 1;

            if (newRetryCount >= prompt.maxRetries) {
              // Max retries reached, remove prompt
              setTimeout(() => removeRetryPrompt(id), 1000);
              return { ...prompt, isRetrying: false };
            }

            // Execute retry
            prompt.onRetry();

            return {
              ...prompt,
              currentRetry: newRetryCount,
              isRetrying: true,
            };
          }
          return prompt;
        }),
      );

      // Reset retrying state after delay
      setTimeout(() => {
        setRetryPrompts((prev) =>
          prev.map((prompt) =>
            prompt.id === id ? { ...prompt, isRetrying: false } : prompt,
          ),
        );
      }, 1000);
    },
    [removeRetryPrompt],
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
            <MessageItem
              key={message.id}
              message={message}
              onRemove={onRemove}
            />
          ))}
        </div>
      )}

      {/* Bottom messages */}
      {bottomMessages.length > 0 && (
        <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50 flex flex-col gap-2 max-w-md w-full px-4">
          {bottomMessages.map((message) => (
            <MessageItem
              key={message.id}
              message={message}
              onRemove={onRemove}
            />
          ))}
        </div>
      )}

      {/* Center messages */}
      {centerMessages.length > 0 && (
        <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 flex flex-col gap-2 max-w-md w-full px-4">
          {centerMessages.map((message) => (
            <MessageItem
              key={message.id}
              message={message}
              onRemove={onRemove}
            />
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
  useEffect(() => {
    if (message.duration > 0) {
      const timer = setTimeout(() => {
        onRemove(message.id);
      }, message.duration);

      return () => clearTimeout(timer);
    }
  }, [message.id, message.duration, onRemove]);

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
        return "bg-red-50 border-red-200";
      case "warning":
        return "bg-yellow-50 border-yellow-200";
      case "info":
        return "bg-blue-50 border-blue-200";
    }
  };

  return (
    <div
      className={`flex items-start gap-3 p-4 rounded-lg border shadow-lg animate-slide-in ${getBackgroundColor()}`}
      role="alert"
    >
      <div className="flex-shrink-0 mt-0.5">{getIcon()}</div>
      <div className="flex-1 text-sm text-gray-800">{message.message}</div>
      {message.closable && (
        <button
          onClick={() => onRemove(message.id)}
          className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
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
        <NotificationItem
          key={notification.id}
          notification={notification}
          onRemove={onRemove}
        />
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
  return (
    <div
      className="bg-white border border-orange-200 rounded-lg shadow-lg p-4 animate-slide-in"
      role="alert"
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-orange-500" />
          <h3 className="font-semibold text-gray-900">{notification.title}</h3>
        </div>
        {notification.closable && (
          <button
            onClick={() => onRemove(notification.id)}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close notification"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <p className="text-sm text-gray-700 mb-3">{notification.message}</p>
      {notification.actions && notification.actions.length > 0 && (
        <div className="flex gap-2">
          {notification.actions.map((action, index) => (
            <button
              key={index}
              onClick={() => {
                action.onClick();
                onRemove(notification.id);
              }}
              className="flex items-center gap-1 px-3 py-1.5 text-sm bg-orange-500 text-white rounded hover:bg-orange-600 transition-colors"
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
  onRetry: (id: string) => void;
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
          key={prompt.id}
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
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
}

function RetryPromptItem({ prompt, onRetry, onRemove }: RetryPromptItemProps) {
  const canRetry = prompt.currentRetry < prompt.maxRetries;

  return (
    <div
      className="bg-white border border-red-200 rounded-lg shadow-lg p-4 animate-slide-in"
      role="alert"
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-500" />
          <h3 className="font-semibold text-gray-900">操作失败</h3>
        </div>
        <button
          onClick={() => onRemove(prompt.id)}
          className="text-gray-400 hover:text-gray-600 transition-colors"
          aria-label="Close retry prompt"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <p className="text-sm text-gray-700 mb-3">{prompt.message}</p>
      {prompt.showProgress && (
        <div className="mb-3">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>重试次数</span>
            <span>
              {prompt.currentRetry} / {prompt.maxRetries}
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-500 h-2 rounded-full transition-all duration-300"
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
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw
              className={`w-4 h-4 ${prompt.isRetrying ? "animate-spin" : ""}`}
            />
            {prompt.isRetrying ? "重试中..." : "重试"}
          </button>
        ) : (
          <div className="text-sm text-gray-600">
            已达到最大重试次数，请联系技术支持
          </div>
        )}
      </div>
    </div>
  );
}
