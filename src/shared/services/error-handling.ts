// Error handling infrastructure for API error integration
import { UserFriendlyError } from './api';
import { translations } from '../constants/translations';

// Get translation function
const getTranslation = (key: string): string => {
    const lang = (localStorage.getItem('language') || 'zh') as 'en' | 'zh';
    return (translations[lang] as any)[key] || key;
};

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

// Retry callback function type
export type RetryCallback = () => Promise<void>;

// Retry state for tracking retry attempts
export interface RetryState {
    id: string;
    callback: RetryCallback;
    currentRetry: number;
    maxRetries: number;
    baseDelay: number;
    isRetrying: boolean;
    lastError?: Error;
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
        onRetry: () => Promise<void>,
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

// Retry Manager class for handling retry logic
export class RetryManager {
    private retryStates: Map<string, RetryState> = new Map();

    // Create a new retry state
    createRetryState(
        id: string,
        callback: RetryCallback,
        options?: RetryOptions
    ): RetryState {
        const retryState: RetryState = {
            id,
            callback,
            currentRetry: 0,
            maxRetries: options?.maxRetries ?? 3,
            baseDelay: options?.retryDelay ?? 1000,
            isRetrying: false,
        };

        this.retryStates.set(id, retryState);
        return retryState;
    }

    // Execute retry with exponential backoff
    async executeRetry(id: string): Promise<boolean> {
        const state = this.retryStates.get(id);
        if (!state) {
            console.error(`Retry state not found for id: ${id}`);
            return false;
        }

        // Check if max retries reached
        if (state.currentRetry >= state.maxRetries) {
            console.warn(`Max retries (${state.maxRetries}) reached for ${id}`);
            return false;
        }

        // Mark as retrying
        state.isRetrying = true;
        state.currentRetry++;

        // Calculate exponential backoff delay: baseDelay * 2^(currentRetry - 1)
        const delay = state.baseDelay * Math.pow(2, state.currentRetry - 1);

        try {
            // Wait for the backoff delay
            await new Promise((resolve) => setTimeout(resolve, delay));

            // Execute the retry callback
            await state.callback();

            // Retry succeeded
            state.isRetrying = false;
            this.retryStates.delete(id); // Clean up successful retry
            return true;
        } catch (error) {
            // Retry failed
            state.isRetrying = false;
            state.lastError = error as Error;

            // Check if we should retry again
            if (state.currentRetry < state.maxRetries) {
                console.log(
                    `Retry ${state.currentRetry}/${state.maxRetries} failed, will retry again`
                );
                return false;
            } else {
                console.error(
                    `All retries exhausted for ${id}`,
                    state.lastError
                );
                return false;
            }
        }
    }

    // Get retry state
    getRetryState(id: string): RetryState | undefined {
        return this.retryStates.get(id);
    }

    // Remove retry state
    removeRetryState(id: string): void {
        this.retryStates.delete(id);
    }

    // Clear all retry states
    clearAll(): void {
        this.retryStates.clear();
    }
}

// Error Manager class
export class ErrorManager {
    private router: Router;
    private notificationSystem: NotificationSystem;
    private retryManager: RetryManager;
    private static instance: ErrorManager | null = null;

    constructor(router: Router, notificationSystem: NotificationSystem) {
        this.router = router;
        this.notificationSystem = notificationSystem;
        this.retryManager = new RetryManager();
    }

    // Singleton pattern
    static getInstance(): ErrorManager | null {
        return ErrorManager.instance;
    }

    static setInstance(instance: ErrorManager): void {
        ErrorManager.instance = instance;
    }

    // Get retry manager
    getRetryManager(): RetryManager {
        return this.retryManager;
    }

    // Execute error action based on error type
    async executeAction(error: UserFriendlyError, source?: string): Promise<void> {
        const action = error.action as ErrorAction;

        console.log('[ErrorManager] Executing action:', {
            action,
            code: error.code,
            message: error.message,
            source
        });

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
                console.log('[ErrorManager] NONE action - no operation');
                break;
            default:
                console.warn(`Unknown error action: ${action}`);
        }
    }

    // Handle authentication errors - redirect to login
    private async handleRedirectLogin(error: UserFriendlyError): Promise<void> {
        console.log('[ErrorManager] Handling REDIRECT_LOGIN');

        // Save current path for redirect after login
        this.router.saveCurrentPath();
        console.log('[ErrorManager] Current path saved');

        // Clear authentication token and user data
        // Use multiple methods to ensure complete cleanup
        try {
            // Clear from localStorage
            localStorage.removeItem('access_token');
            localStorage.removeItem('user_profile');
            localStorage.removeItem('jobflux-user');

            // Clear from sessionStorage if exists
            sessionStorage.removeItem('access_token');
            sessionStorage.removeItem('user_profile');

            console.log('[ErrorManager] Auth data cleared');
        } catch (e) {
            console.error('Failed to clear authentication data:', e);
        }

        // Show message before redirect
        this.notificationSystem.showMessage(
            error.message || getTranslation('errorLoginExpired'),
            'warning',
            { duration: 3000, closable: true }
        );

        console.log('[ErrorManager] Warning message shown');

        // Redirect to login page after a short delay
        setTimeout(() => {
            console.log('[ErrorManager] Redirecting to auth page');
            this.router.replace('auth');
        }, 500);
    }

    // Handle business logic errors - show message
    private async handleShowMessage(
        error: UserFriendlyError,
        source?: string
    ): Promise<void> {
        // Determine message position based on error code and source
        const position = this.getMessagePosition(error.code, source);

        // Determine message type based on error severity
        const messageType = this.getMessageType(error.code);

        this.notificationSystem.showMessage(
            error.message,
            messageType,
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
        // Generate unique retry ID
        const retryId = `retry_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        // Create retry callback - this will be set by the component/service
        // For now, we create a placeholder that logs the retry attempt
        const retryCallback: RetryCallback = async () => {
            console.log('Retry callback executed for:', source);
            // The actual retry logic will be provided by the service layer
            // This is just a placeholder to demonstrate the retry mechanism
        };

        // Create retry state
        const retryState = this.retryManager.createRetryState(
            retryId,
            retryCallback,
            {
                maxRetries: 3,
                retryDelay: 1000,
                showProgress: true,
            }
        );

        // Show retry prompt with actual retry handler
        this.notificationSystem.showRetryPrompt(
            error.message,
            async () => {
                // Execute retry with exponential backoff
                const success = await this.retryManager.executeRetry(retryId);

                if (success) {
                    // Retry succeeded - hide the retry prompt
                    console.log('Retry succeeded for:', source);
                    // The notification system will handle hiding the prompt
                } else {
                    // Check if max retries reached
                    const state = this.retryManager.getRetryState(retryId);
                    if (state && state.currentRetry >= state.maxRetries) {
                        // Max retries reached - show support message
                        this.notificationSystem.showMessage(
                            getTranslation('errorMaxRetriesReached'),
                            'error',
                            {
                                duration: 0,
                                closable: true,
                            }
                        );
                        this.retryManager.removeRetryState(retryId);
                    }
                }
            },
            {
                maxRetries: 3,
                retryDelay: 1000,
                showProgress: true,
            }
        );
    }

    // Set retry callback for a specific error
    setRetryCallback(errorId: string, callback: RetryCallback): void {
        const state = this.retryManager.getRetryState(errorId);
        if (state) {
            state.callback = callback;
        }
    }

    // Handle configuration errors - show notification
    private async handleNotify(error: UserFriendlyError): Promise<void> {
        this.notificationSystem.showNotification(
            getTranslation('configurationError'),
            error.message,
            {
                duration: 0, // Don't auto-hide
                closable: true,
                actions: [
                    {
                        label: getTranslation('configurationManagement'),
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
            getTranslation('pageNotFoundMessage'),
            'error',
            {
                duration: 0,
                closable: true,
            }
        );
    }

    // Determine message position based on error source
    private getMessagePosition(errorCode: number, source?: string): 'top' | 'bottom' | 'center' {
        // // Priority 1: Determine by error code range
        // // User related errors (3xxxx) - show in center (near forms)
        // if (errorCode >= 30000 && errorCode < 40000) {
        //     return 'center';
        // }

        // // File related errors (7xxxx) - show at bottom (file operation area)
        // if (errorCode >= 70000 && errorCode < 80000) {
        //     return 'bottom';
        // }

        // // Interview related errors (6xxxx) - show at top (interview interface)
        // if (errorCode >= 60000 && errorCode < 70000) {
        //     return 'top';
        // }

        // // Resume related errors (5xxxx) - show at bottom (file/upload area)
        // if (errorCode >= 50000 && errorCode < 60000) {
        //     return 'bottom';
        // }

        // // Priority 2: Determine by source if error code doesn't match specific ranges
        // if (source) {
        //     // Authentication and user operations - center
        //     if (source.includes('auth') || source.includes('user') || source.includes('login') || source.includes('register')) {
        //         return 'center';
        //     }

        //     // File operations - bottom
        //     if (source.includes('file') || source.includes('upload') || source.includes('resume')) {
        //         return 'bottom';
        //     }

        //     // Interview operations - top
        //     if (source.includes('interview') || source.includes('chat') || source.includes('session')) {
        //         return 'top';
        //     }

        //     // Configuration operations - top
        //     if (source.includes('config') || source.includes('settings')) {
        //         return 'top';
        //     }
        // }

        // Default: show at top
        return 'top';
    }

    // Determine message type based on error code
    private getMessageType(errorCode: number): 'error' | 'warning' | 'info' {
        // System errors (1xxxx) - error (will be handled by retry)
        if (errorCode >= 10000 && errorCode < 20000) {
            return 'error';
        }

        // Authentication errors (2xxxx) - warning (will redirect)
        if (errorCode >= 20000 && errorCode < 30000) {
            return 'warning';
        }

        // User errors (3xxxx) - warning (user input issues)
        if (errorCode >= 30000 && errorCode < 40000) {
            return 'warning';
        }

        // Configuration errors (4xxxx) - error (system config issues)
        if (errorCode >= 40000 && errorCode < 50000) {
            return 'error';
        }

        // Business logic errors (5xxxx, 6xxxx, 7xxxx) - error
        if (errorCode >= 50000 && errorCode < 80000) {
            return 'error';
        }

        // Default: error
        return 'error';
    }
}
