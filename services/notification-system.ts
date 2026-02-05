// Basic notification system implementation
import {
    NotificationSystem,
    MessageOptions,
    NotificationOptions,
    RetryOptions,
} from './error-handling';

// Generate unique ID for notifications
const generateId = (): string => {
    return `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Basic notification system implementation
export class BasicNotificationSystem implements NotificationSystem {
    private messages: Map<string, NodeJS.Timeout> = new Map();
    private notifications: Map<string, NodeJS.Timeout> = new Map();

    showMessage(
        message: string,
        type: 'error' | 'warning' | 'info',
        options?: MessageOptions
    ): string {
        const id = generateId();
        const duration = options?.duration ?? 5000;

        // Log message to console for now
        console.log(`[${type.toUpperCase()}] ${message}`);

        // Auto-hide after duration
        if (duration > 0) {
            const timeout = setTimeout(() => {
                this.hideMessage(id);
            }, duration);
            this.messages.set(id, timeout);
        }

        // Dispatch custom event for UI components to listen
        window.dispatchEvent(
            new CustomEvent('notification:message', {
                detail: { id, message, type, options },
            })
        );

        return id;
    }

    showNotification(
        title: string,
        message: string,
        options?: NotificationOptions
    ): string {
        const id = generateId();
        const duration = options?.duration ?? 0;

        // Log notification to console
        console.log(`[NOTIFICATION] ${title}: ${message}`);

        // Auto-hide after duration if specified
        if (duration > 0) {
            const timeout = setTimeout(() => {
                this.hideNotification(id);
            }, duration);
            this.notifications.set(id, timeout);
        }

        // Dispatch custom event for UI components
        window.dispatchEvent(
            new CustomEvent('notification:notify', {
                detail: { id, title, message, options },
            })
        );

        return id;
    }

    showRetryPrompt(
        message: string,
        onRetry: () => void,
        options?: RetryOptions
    ): string {
        const id = generateId();

        // Log retry prompt
        console.log(`[RETRY] ${message}`);

        // Dispatch custom event with retry callback
        window.dispatchEvent(
            new CustomEvent('notification:retry', {
                detail: { id, message, onRetry, options },
            })
        );

        return id;
    }

    hideMessage(messageId: string): void {
        const timeout = this.messages.get(messageId);
        if (timeout) {
            clearTimeout(timeout);
            this.messages.delete(messageId);
        }

        // Dispatch hide event
        window.dispatchEvent(
            new CustomEvent('notification:hide-message', {
                detail: { id: messageId },
            })
        );
    }

    hideNotification(notificationId: string): void {
        const timeout = this.notifications.get(notificationId);
        if (timeout) {
            clearTimeout(timeout);
            this.notifications.delete(notificationId);
        }

        // Dispatch hide event
        window.dispatchEvent(
            new CustomEvent('notification:hide-notification', {
                detail: { id: notificationId },
            })
        );
    }

    // Clean up all timers
    cleanup(): void {
        this.messages.forEach((timeout) => clearTimeout(timeout));
        this.notifications.forEach((timeout) => clearTimeout(timeout));
        this.messages.clear();
        this.notifications.clear();
    }
}
