// Shared services exports
export * from './api';
export * from './base-service';
export * from './file-service';
export * from './audio-service';
export * from './notification-service';

// Export error-handling but exclude Router (use router.ts instead)
export {
    ErrorAction,
    ErrorManager,
    RetryManager as ErrorRetryManager,
    type ErrorState,
    type MessageOptions,
    type NotificationAction,
    type NotificationOptions,
    type RetryOptions,
    type RetryCallback,
    type RetryState,
    type NotificationSystem,
} from './error-handling';

// Export router (primary Router interface)
export * from './router';
