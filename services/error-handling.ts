// Error handling infrastructure for API error integration
import { UserFriendlyError } from './api';

// Error action types
export enum ErrorAction {
    REDIRECT_LOGIN = 'REDIRECT_LOGIN',
    SHOW_MESSAGE = 'SHOW_MESSAGE',
    RETRY = 'RETRY',
    NOTIFY = 'NOTIFY',
    NONE = 'NONE',
}

// Error state in the context
export interface ErrorState {
    id: string;
    code: number;
    message: string;
    action: ErrorAction;
    requestId?: string;
    timestamp: number;
    source?: string;
    retryCount?: number;
    maxRetries?: number;
    retryable?: boolean;
}

// Message display options
export interface MessageOptions {
    duration?: number;
    closable?: boolean;
    position?: 'top' | 'bottom' | 'center';
}

// Notification action button
export interface NotificationAction {
    label: string;
    onClick: () => void;
}

// Notification options
export interface NotificationOptions {
    duration?: number;
    closable?: boolean;
    actions?: NotificationAction[];
}

// Retry prompt options
export interface RetryOptions {
    maxRetries?: number;
    retryDelay?: number;
    showProgress?: boolean;
}

// Notification system interface
export interface NotificationSystem {
    showMessage(
        message: string,
        type: 'error' | 'warning' | 'info',
        options?: MessageOptions
    ): string;
    showNotification(
        title: string,
        message: string,
        options?: NotificationOptions
    ): string;
    showRetryPrompt(
        message: string,
        onRetry: () => void,
        options?: RetryOptions
    ): string;
    hideMessage(messageId: string): void;
    hideNotification(notificationId: string): void;
}

// Router interface for navigation
export interface Router {
    push(path: string, state?: any): void;
    replace(path: string, state?: any): void;
    getCurrentPath(): string;
    saveCurrentPath(): void;
    getRedirectPath(): string | null;
    clearRedirectPath(): void;
}

// Error Manager class
export class ErrorManager {
    private router: Router;
    private notificationSystem: NotificationSystem;
    private static instance: ErrorManager | null = null;

    constructor(router: Router, notificationSystem: NotificationSystem) {
        this.router = router;
        this.notificationSystem = notificationSystem;
    }

    // Singleton pattern
    static getInstance(): ErrorManager | null {
        return ErrorManager.instance;
    }

    static setInstance(instance: ErrorManager): void {
        ErrorManager.instance = instance;
    }

    // Execute error action based on error type
    async executeAction(error: UserFriendlyError, source?: string): Promise<void> {
        const action = error.action as ErrorAction;

        switch (action) {
            case ErrorAction.REDIRECT_LOGIN:
                await this.handleRedirectLogin(error);
                break;
            case ErrorAction.SHOW_MESSAGE:
                await this.handleShowMessage(error, source);
                break;
            case ErrorAction.RETRY:
                await this.handleRetry(error, source);
                break;
            case ErrorAction.NOTIFY:
                await this.handleNotify(error);
                break;
            case ErrorAction.NONE:
                // Do nothing for NONE action
                break;
            default:
                console.warn(`Unknown error action: ${action}`);
        }
    }

    // Handle authentication errors - redirect to login
    private async handleRedirectLogin(error: UserFriendlyError): Promise<void> {
        // Save current path for redirect after login
        this.router.saveCurrentPath();

        // Clear authentication token and user data
        // Use multiple methods to ensure complete cleanup
        try {
            // Clear from localStorage
            localStorage.removeItem('access_token');
            localStorage.removeItem('user_profile');

            // Clear from sessionStorage if exists
            sessionStorage.removeItem('access_token');
            sessionStorage.removeItem('user_profile');
        } catch (e) {
            console.error('Failed to clear authentication data:', e);
        }

        // Show message before redirect
        this.notificationSystem.showMessage(
            error.message || '登录已过期，请重新登录',
            'warning',
            { duration: 3000, closable: true }
        );

        // Redirect to login page after a short delay
        setTimeout(() => {
            this.router.replace('auth');
        }, 500);
    }

    // Handle business logic errors - show message
    private async handleShowMessage(
        error: UserFriendlyError,
        source?: string
    ): Promise<void> {
        // Determine message position based on source
        const position = this.getMessagePosition(source);

        this.notificationSystem.showMessage(
            error.message,
            'error',
            {
                duration: 5000,
                closable: true,
                position,
            }
        );
    }

    // Handle system errors - show retry prompt
    private async handleRetry(
        error: UserFriendlyError,
        source?: string
    ): Promise<void> {
        this.notificationSystem.showRetryPrompt(
            error.message,
            () => {
                // Retry callback will be handled by the component
                console.log('Retry requested for:', source);
            },
            {
                maxRetries: 3,
                retryDelay: 1000,
                showProgress: true,
            }
        );
    }

    // Handle configuration errors - show notification
    private async handleNotify(error: UserFriendlyError): Promise<void> {
        this.notificationSystem.showNotification(
            '配置错误',
            error.message,
            {
                duration: 0, // Don't auto-hide
                closable: true,
                actions: [
                    {
                        label: '前往配置',
                        onClick: () => {
                            this.router.push('/configuration');
                        },
                    },
                ],
            }
        );
    }

    // Handle error boundary errors
    handleBoundaryError(error: Error, errorInfo: any): void {
        console.error('Error boundary caught:', error, errorInfo);

        this.notificationSystem.showMessage(
            '应用遇到错误，请刷新页面重试',
            'error',
            {
                duration: 0,
                closable: true,
            }
        );
    }

    // Determine message position based on error source
    private getMessagePosition(source?: string): 'top' | 'bottom' | 'center' {
        if (!source) return 'top';

        // Map source to position
        if (source.includes('auth')) return 'center';
        if (source.includes('file')) return 'bottom';
        if (source.includes('interview')) return 'top';

        return 'top';
    }
}
