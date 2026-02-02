// Global Toast Notification System
import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';

// Notification types
export type NotificationType = 'success' | 'error' | 'warning' | 'info';

// Notification interface
export interface Notification {
    id: string;
    type: NotificationType;
    message: string;
    duration?: number;
}

// Notification context type
interface NotificationContextType {
    notifications: Notification[];
    showNotification: (type: NotificationType, message: string, duration?: number) => void;
    removeNotification: (id: string) => void;
    success: (message: string, duration?: number) => void;
    error: (message: string, duration?: number) => void;
    warning: (message: string, duration?: number) => void;
    info: (message: string, duration?: number) => void;
}

// Create context
const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

// Notification Provider Props
interface NotificationProviderProps {
    children: ReactNode;
}

// Notification Provider Component
export function NotificationProvider({ children }: NotificationProviderProps) {
    const [notifications, setNotifications] = useState<Notification[]>([]);

    const removeNotification = useCallback((id: string) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    }, []);

    const showNotification = useCallback((
        type: NotificationType,
        message: string,
        duration: number = 3000
    ) => {
        const id = `notification-${Date.now()}-${Math.random()}`;
        const notification: Notification = { id, type, message, duration };

        setNotifications(prev => [...prev, notification]);

        // Auto remove after duration
        if (duration > 0) {
            setTimeout(() => {
                removeNotification(id);
            }, duration);
        }
    }, [removeNotification]);

    const success = useCallback((message: string, duration?: number) => {
        showNotification('success', message, duration);
    }, [showNotification]);

    const error = useCallback((message: string, duration?: number) => {
        showNotification('error', message, duration);
    }, [showNotification]);

    const warning = useCallback((message: string, duration?: number) => {
        showNotification('warning', message, duration);
    }, [showNotification]);

    const info = useCallback((message: string, duration?: number) => {
        showNotification('info', message, duration);
    }, [showNotification]);

    return (
        <NotificationContext.Provider
            value= {{
        notifications,
            showNotification,
            removeNotification,
            success,
            error,
            warning,
            info,
            }
}
        >
    { children }
    < NotificationContainer
notifications = { notifications }
onRemove = { removeNotification }
    />
    </NotificationContext.Provider>
    );
}

// Hook to use notifications
export function useNotification(): NotificationContextType {
    const context = useContext(NotificationContext);
    if (!context) {
        throw new Error('useNotification must be used within NotificationProvider');
    }
    return context;
}

// Notification Container Component
interface NotificationContainerProps {
    notifications: Notification[];
    onRemove: (id: string) => void;
}

function NotificationContainer({ notifications, onRemove }: NotificationContainerProps) {
    if (notifications.length === 0) return null;

    return (
        <div className= "fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-md" >
        {
            notifications.map(notification => (
                <Toast
                    key= { notification.id }
                    notification = { notification }
                    onClose = {() => onRemove(notification.id)}
        />
            ))
}
</div>
    );
}

// Toast Component
interface ToastProps {
    notification: Notification;
    onClose: () => void;
}

function Toast({ notification, onClose }: ToastProps) {
    const { type, message } = notification;

    const getIcon = () => {
        switch (type) {
            case 'success':
                return <CheckCircle className="w-5 h-5 text-green-500" />;
            case 'error':
                return <AlertCircle className="w-5 h-5 text-red-500" />;
            case 'warning':
                return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
            case 'info':
                return <Info className="w-5 h-5 text-blue-500" />;
        }
    };

    const getBackgroundColor = () => {
        switch (type) {
            case 'success':
                return 'bg-green-50 border-green-200';
            case 'error':
                return 'bg-red-50 border-red-200';
            case 'warning':
                return 'bg-yellow-50 border-yellow-200';
            case 'info':
                return 'bg-blue-50 border-blue-200';
        }
    };

    return (
        <div
            className= {`flex items-start gap-3 p-4 rounded-lg border shadow-lg animate-slide-in ${getBackgroundColor()}`
}
role = "alert"
    >
    <div className="flex-shrink-0 mt-0.5" >
        { getIcon() }
        </div>
        < div className = "flex-1 text-sm text-gray-800" >
            { message }
            </div>
            < button
onClick = { onClose }
className = "flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
aria - label="Close notification"
    >
    <X className="w-4 h-4" />
        </button>
        </div>
    );
}

// Standalone notification function (for use outside React components)
let globalNotificationHandler: NotificationContextType | null = null;

export function setGlobalNotificationHandler(handler: NotificationContextType) {
    globalNotificationHandler = handler;
}

export const notify = {
    success: (message: string, duration?: number) => {
        globalNotificationHandler?.success(message, duration);
    },
    error: (message: string, duration?: number) => {
        globalNotificationHandler?.error(message, duration);
    },
    warning: (message: string, duration?: number) => {
        globalNotificationHandler?.warning(message, duration);
    },
    info: (message: string, duration?: number) => {
        globalNotificationHandler?.info(message, duration);
    },
};
