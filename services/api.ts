// API Client for jobflux-service integration
import { getAPIConfig } from './config';

// API Response structure
export interface ApiResponse<T = any> {
    code: number;
    message: string;
    data: T;
    request_id: string;
}

// API Error codes
export enum ApiCode {
    SUCCESS = 0,

    // System errors (1xxxx)
    INTERNAL_ERROR = 10001,

    // Authentication errors (2xxxx)
    TOKEN_EXPIRED = 20001,
    TOKEN_INVALID = 20002,
    NO_PERMISSION = 20003,
    NEED_LOGIN = 20004,
    UNSUPPORTED_AUTH_PROTOCOL = 20005,

    // User module (3xxxx)
    USER_ALREADY_EXISTS = 30001,
    USER_NOT_EXIST = 30002,
    USER_PASSWORD_INCORRECT = 30003,

    // LLM/AI configuration (4xxxx)
    LLM_CONFIG_INVALID = 40001,
    UNSUPPORT_LLM_PROVIDER_TYPE = 40002,
    LLM_API_KEY_INVALID = 40003,
    LLM_BASE_URL_INVALID = 40004,
    LLM_UNEXPECTED_RESPONSE = 40005,

    // Resume module (5xxxx)
    RESUME_NOT_EXIST = 50001,

    // Interview session (6xxxx)
    INTERVIEW_SESSION_NOT_EXIST = 60001,
    INTERVIEW_CANNOT_TERMINATE = 60002,

    // File module (7xxxx)
    FILE_NOT_EXIST = 70001,
    UNKNOWN_FILE_TYPE = 70002,
}

// User-friendly error structure
export interface UserFriendlyError {
    code: number;
    message: string;
    action: 'REDIRECT_LOGIN' | 'SHOW_MESSAGE' | 'RETRY' | 'NOTIFY' | 'NONE';
    requestId?: string;
}

// API Error Handler
export class APIErrorHandler {
    static handle(response: ApiResponse): UserFriendlyError {
        const { code, message, request_id: requestId } = response;

        // Success
        if (code === ApiCode.SUCCESS) {
            return { code, message: '操作成功', action: 'NONE', requestId };
        }

        // Authentication errors (2xxxx): redirect to login
        if (code >= 20000 && code < 30000) {
            return {
                code,
                message: code === ApiCode.NO_PERMISSION
                    ? '您没有权限执行此操作'
                    : '登录已失效，请重新登录',
                action: 'REDIRECT_LOGIN',
                requestId,
            };
        }

        // Business logic error handling
        switch (code) {
            // User related
            case ApiCode.USER_ALREADY_EXISTS:
                return {
                    code,
                    message: '该邮箱或手机号已被注册',
                    action: 'SHOW_MESSAGE',
                    requestId,
                };
            case ApiCode.USER_NOT_EXIST:
            case ApiCode.USER_PASSWORD_INCORRECT:
                return {
                    code,
                    message: '用户名或密码错误',
                    action: 'SHOW_MESSAGE',
                    requestId,
                };

            // AI/LLM configuration
            case ApiCode.LLM_CONFIG_INVALID:
            case ApiCode.LLM_API_KEY_INVALID:
                return {
                    code,
                    message: 'AI 配置异常，请检查 API Key 设置',
                    action: 'NOTIFY',
                    requestId,
                };

            // Resume and interview
            case ApiCode.RESUME_NOT_EXIST:
                return {
                    code,
                    message: '简历文件不存在或已被删除',
                    action: 'SHOW_MESSAGE',
                    requestId,
                };
            case ApiCode.INTERVIEW_CANNOT_TERMINATE:
                return {
                    code,
                    message: '当前面试状态无法强制结束',
                    action: 'SHOW_MESSAGE',
                    requestId,
                };

            // File related
            case ApiCode.FILE_NOT_EXIST:
                return {
                    code,
                    message: '文件不存在',
                    action: 'SHOW_MESSAGE',
                    requestId,
                };
            case ApiCode.UNKNOWN_FILE_TYPE:
                return {
                    code,
                    message: '不支持的文件格式',
                    action: 'SHOW_MESSAGE',
                    requestId,
                };

            // System errors
            case ApiCode.INTERNAL_ERROR:
                return {
                    code,
                    message: '系统繁忙，请稍后再试',
                    action: 'RETRY',
                    requestId,
                };

            // Default fallback
            default:
                return {
                    code,
                    message: message || '请求执行失败',
                    action: 'SHOW_MESSAGE',
                    requestId,
                };
        }
    }
}

// HTTP Request options
interface RequestOptions {
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    headers?: Record<string, string>;
    body?: any;
    signal?: AbortSignal;
}

// APIClient class
export class APIClient {
    private baseURL: string;
    private authToken: string | null = null;

    constructor(baseURL: string = '/jobflux-service') {
        this.baseURL = baseURL;
        this.loadToken();
    }

    // Load token from localStorage
    private loadToken(): void {
        try {
            this.authToken = localStorage.getItem('access_token');
        } catch (error) {
            console.error('Failed to load token from localStorage:', error);
        }
    }

    // Set authentication token
    setToken(token: string | null): void {
        this.authToken = token;
        if (token) {
            try {
                localStorage.setItem('access_token', token);
            } catch (error) {
                console.error('Failed to save token to localStorage:', error);
            }
        } else {
            try {
                localStorage.removeItem('access_token');
            } catch (error) {
                console.error('Failed to remove token from localStorage:', error);
            }
        }
    }

    // Get current token
    getToken(): string | null {
        return this.authToken;
    }

    // Request interceptor: inject JWT token
    private buildHeaders(customHeaders?: Record<string, string>): Record<string, string> {
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            ...customHeaders,
        };

        if (this.authToken) {
            headers['Authorization'] = `Bearer ${this.authToken}`;
        }

        return headers;
    }

    // Response interceptor: handle API response
    private async handleResponse<T>(response: Response): Promise<T> {
        const contentType = response.headers.get('content-type');

        if (!contentType || !contentType.includes('application/json')) {
            throw new Error('Invalid response format');
        }

        const apiResponse: ApiResponse<T> = await response.json();

        // Handle error responses
        if (apiResponse.code !== ApiCode.SUCCESS) {
            const error = APIErrorHandler.handle(apiResponse);

            // Auto redirect to login for auth errors
            if (error.action === 'REDIRECT_LOGIN') {
                this.setToken(null);
                // Trigger login redirect (can be handled by app-level error boundary)
                window.dispatchEvent(new CustomEvent('auth:required'));
            }

            throw new Error(error.message);
        }

        return apiResponse.data;
    }

    // Generic request method
    private async request<T>(
        endpoint: string,
        options: RequestOptions
    ): Promise<T> {
        const url = `${this.baseURL}${endpoint}`;
        const headers = this.buildHeaders(options.headers);

        const fetchOptions: RequestInit = {
            method: options.method,
            headers,
            signal: options.signal,
        };

        if (options.body && options.method !== 'GET') {
            fetchOptions.body = JSON.stringify(options.body);
        }

        try {
            const response = await fetch(url, fetchOptions);
            return await this.handleResponse<T>(response);
        } catch (error) {
            if (error instanceof Error) {
                throw error;
            }
            throw new Error('Network request failed');
        }
    }

    // GET request
    async get<T>(endpoint: string, signal?: AbortSignal): Promise<T> {
        return this.request<T>(endpoint, { method: 'GET', signal });
    }

    // POST request
    async post<T>(endpoint: string, body?: any, signal?: AbortSignal): Promise<T> {
        return this.request<T>(endpoint, { method: 'POST', body, signal });
    }

    // PUT request
    async put<T>(endpoint: string, body?: any, signal?: AbortSignal): Promise<T> {
        return this.request<T>(endpoint, { method: 'PUT', body, signal });
    }

    // PATCH request
    async patch<T>(endpoint: string, body?: any, signal?: AbortSignal): Promise<T> {
        return this.request<T>(endpoint, { method: 'PATCH', body, signal });
    }

    // DELETE request
    async delete<T>(endpoint: string, signal?: AbortSignal): Promise<T> {
        return this.request<T>(endpoint, { method: 'DELETE', signal });
    }
}

// SSE Event types
export interface SSEMessage {
    type: 'data' | 'control';
    content: string;
}

// SSEClient class for Server-Sent Events
export class SSEClient {
    private eventSource: EventSource | null = null;
    private baseURL: string;

    constructor(baseURL: string = '/jobflux-service') {
        this.baseURL = baseURL;
    }

    // Start interview chat with SSE
    async startInterviewChat(
        interviewId: string,
        fileId: string,
        token: string,
        onMessage: (data: string) => void,
        onComplete: () => void,
        onError: (error: Error) => void
    ): Promise<void> {
        // Close existing connection
        this.disconnect();

        const url = `${this.baseURL}/cognitive/interviews/${interviewId}/chat?file_id=${fileId}`;

        try {
            // Note: EventSource doesn't support custom headers directly
            // For authentication, we may need to pass token as query parameter
            // or use a different approach for SSE with auth
            const urlWithAuth = `${url}&token=${encodeURIComponent(token)}`;

            this.eventSource = new EventSource(urlWithAuth);

            this.eventSource.onmessage = (event) => {
                try {
                    const message: SSEMessage = JSON.parse(event.data);

                    if (message.type === 'data') {
                        onMessage(message.content);
                    } else if (message.type === 'control') {
                        if (message.content === 'interview done') {
                            onComplete();
                            this.disconnect();
                        }
                    }
                } catch (error) {
                    console.error('Failed to parse SSE message:', error);
                }
            };

            this.eventSource.onerror = (event) => {
                const error = new Error('SSE connection error');
                onError(error);
                this.disconnect();
            };

        } catch (error) {
            onError(error instanceof Error ? error : new Error('Failed to start SSE connection'));
        }
    }

    // Disconnect SSE connection
    disconnect(): void {
        if (this.eventSource) {
            this.eventSource.close();
            this.eventSource = null;
        }
    }

    // Check if connected
    isConnected(): boolean {
        return this.eventSource !== null && this.eventSource.readyState === EventSource.OPEN;
    }
}

// Retry Manager with exponential backoff
export class RetryManager {
    /**
     * Execute an operation with retry logic
     * @param operation - The async operation to retry
     * @param maxRetries - Maximum number of retry attempts (default: 3)
     * @param delay - Initial delay in milliseconds (default: 1000)
     * @param backoffMultiplier - Multiplier for exponential backoff (default: 2)
     * @returns Promise with the operation result
     */
    static async withRetry<T>(
        operation: () => Promise<T>,
        maxRetries: number = 3,
        delay: number = 1000,
        backoffMultiplier: number = 2
    ): Promise<T> {
        let lastError: Error | null = null;
        let currentDelay = delay;

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                return await operation();
            } catch (error) {
                lastError = error instanceof Error ? error : new Error('Unknown error');

                // Don't retry on last attempt
                if (attempt === maxRetries) {
                    break;
                }

                // Check if error is retryable
                if (!this.isRetryableError(error)) {
                    throw lastError;
                }

                // Wait before retry with exponential backoff
                await this.sleep(currentDelay);
                currentDelay *= backoffMultiplier;

                console.warn(`Retry attempt ${attempt + 1}/${maxRetries} after ${currentDelay}ms`);
            }
        }

        throw lastError || new Error('Operation failed after retries');
    }

    /**
     * Check if an error is retryable
     * @param error - The error to check
     * @returns true if the error should be retried
     */
    private static isRetryableError(error: any): boolean {
        // Network errors are retryable
        if (error instanceof TypeError && error.message.includes('fetch')) {
            return true;
        }

        // Timeout errors are retryable
        if (error.name === 'AbortError') {
            return true;
        }

        // System errors (5xx) are retryable
        if (error.message && error.message.includes('系统繁忙')) {
            return true;
        }

        // Default: don't retry
        return false;
    }

    /**
     * Sleep for a specified duration
     * @param ms - Duration in milliseconds
     */
    private static sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Get basic service base URL from environment variable or use default
const getBasicServiceBaseURL = (): string => {
    return getAPIConfig().basicServiceBaseURL;
};

// Get cognitive service base URL from environment variable or use default
const getCognitiveServiceBaseURL = (): string => {
    return getAPIConfig().cognitiveServiceBaseURL;
};

// Create singleton instances with configurable base URL
export const basicServiceAPIClient = new APIClient(getBasicServiceBaseURL());
export const cognitiveServiceAPIClient = new APIClient(getCognitiveServiceBaseURL());
export const sseClient = new SSEClient(getCognitiveServiceBaseURL());

// Export factory functions for custom instances
export const createAPIClient = (baseURL?: string) => new APIClient(baseURL || getBasicServiceBaseURL());
export const createSSEClient = (baseURL?: string) => new SSEClient(baseURL || getCognitiveServiceBaseURL());

