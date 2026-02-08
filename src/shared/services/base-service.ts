// Base Service class for automatic error handling integration
import { ErrorManager, RetryCallback } from './error-handling';
import { UserFriendlyError, APIErrorHandler, ApiResponse, ApiCode } from './api';

/**
 * BaseService provides automatic error handling for all service layer API calls
 * Services should extend this class to inherit error handling capabilities
 */
export abstract class BaseService {
    protected errorManager: ErrorManager | null;

    constructor(errorManager?: ErrorManager | null) {
        this.errorManager = errorManager || ErrorManager.getInstance();
    }

    /**
     * Wrap API calls with automatic error handling and retry support
     * @param apiCall - The API call function to execute
     * @param source - Optional source identifier for error tracking
     * @param enableRetry - Whether to enable automatic retry for this call
     * @returns Promise with the API call result
     * @throws Error with user-friendly message after error handling
     */
    protected async handleAPICall<T>(
        apiCall: () => Promise<T>,
        source?: string,
        enableRetry: boolean = true
    ): Promise<T> {
        try {
            // Execute the API call
            const result = await apiCall();
            return result;
        } catch (error) {
            // Handle the error through the error management system
            await this.handleError(error, source, enableRetry ? apiCall : undefined);

            // Re-throw the error for component-level handling
            throw error;
        }
    }

    /**
     * Handle errors through the ErrorManager
     * @param error - The error to handle
     * @param source - Optional source identifier
     * @param retryCallback - Optional callback for retry functionality
     */
    private async handleError(
        error: any,
        source?: string,
        retryCallback?: () => Promise<any>
    ): Promise<void> {
        // If no error manager is available, skip error handling
        if (!this.errorManager) {
            console.warn('ErrorManager not available, skipping error handling');
            return;
        }

        try {
            // Check if error is already a UserFriendlyError
            let userFriendlyError: UserFriendlyError | null = null;

            if (this.isUserFriendlyError(error)) {
                userFriendlyError = error;
                console.log('[BaseService] Handling UserFriendlyError:', {
                    code: userFriendlyError.code,
                    action: userFriendlyError.action,
                    message: userFriendlyError.message,
                    source
                });
            } else {
                // Try to parse error message as API response
                userFriendlyError = this.parseError(error);
                console.log('[BaseService] Parsed error:', {
                    original: error,
                    parsed: userFriendlyError,
                    source
                });
            }

            if (userFriendlyError) {
                // If this is a retryable error and we have a retry callback, set it up
                if (
                    userFriendlyError.action === 'RETRY' &&
                    retryCallback &&
                    this.errorManager
                ) {
                    // Generate retry ID based on error and source
                    const retryId = `retry_${userFriendlyError.code}_${source || 'unknown'}_${Date.now()}`;

                    // Create retry callback wrapper
                    const wrappedRetryCallback: RetryCallback = async () => {
                        try {
                            await retryCallback();
                        } catch (retryError) {
                            console.error('Retry failed:', retryError);
                            throw retryError;
                        }
                    };

                    // Create retry state in the retry manager
                    this.errorManager.getRetryManager().createRetryState(
                        retryId,
                        wrappedRetryCallback,
                        {
                            maxRetries: 3,
                            retryDelay: 1000,
                            showProgress: true,
                        }
                    );
                }

                // Execute the error action
                console.log('[BaseService] Executing error action:', userFriendlyError.action);
                await this.errorManager.executeAction(userFriendlyError, source);
            } else {
                console.warn('[BaseService] Could not parse error:', error);
            }
        } catch (e) {
            console.error('Failed to handle error through ErrorManager:', e);
        }
    }

    /**
     * Check if an error is a UserFriendlyError
     * @param error - The error to check
     * @returns true if error is UserFriendlyError
     */
    private isUserFriendlyError(error: any): error is UserFriendlyError {
        return (
            error &&
            typeof error.code === 'number' &&
            typeof error.message === 'string' &&
            typeof error.action === 'string'
        );
    }

    /**
     * Parse generic error into UserFriendlyError
     * @param error - The error to parse
     * @returns UserFriendlyError or null
     */
    private parseError(error: any): UserFriendlyError | null {
        // If error has a message property, try to extract error info
        if (error && error.message) {
            // Create a mock API response for error handling
            const mockResponse: ApiResponse = {
                code: ApiCode.INTERNAL_ERROR,
                message: error.message,
                data: null,
                request_id: '',
            };

            // Use APIErrorHandler to convert to UserFriendlyError
            return APIErrorHandler.handle(mockResponse);
        }

        return null;
    }

    /**
     * Set the error manager instance
     * @param errorManager - The ErrorManager instance to use
     */
    setErrorManager(errorManager: ErrorManager | null): void {
        this.errorManager = errorManager;
    }

    /**
     * Get the current error manager instance
     * @returns The ErrorManager instance or null
     */
    getErrorManager(): ErrorManager | null {
        return this.errorManager;
    }
}
