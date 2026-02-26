// API Client for jobflux-service integration
import { getAPIConfig } from './config';
import { translations } from '@shared/constants/translations';

// Get translation function
const getTranslation = (key: string): string => {
    const lang = (localStorage.getItem('jobflux-lang') || 'zh') as 'en' | 'zh';
    return (translations[lang] as any)[key] || key;
};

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
export class UserFriendlyError extends Error {
    code: number;
    action: 'REDIRECT_LOGIN' | 'SHOW_MESSAGE' | 'RETRY' | 'NOTIFY' | 'NONE';
    requestId?: string;

    constructor(
        code: number,
        message: string,
        action: 'REDIRECT_LOGIN' | 'SHOW_MESSAGE' | 'RETRY' | 'NOTIFY' | 'NONE',
        requestId?: string
    ) {
        super(message);
        this.name = 'UserFriendlyError';
        this.code = code;
        this.action = action;
        this.requestId = requestId;
    }
}

// API Error Handler
export class APIErrorHandler {
    static handle(response: ApiResponse): UserFriendlyError {
        const { code, message, request_id: requestId } = response;

        // Success
        if (code === ApiCode.SUCCESS) {
            return new UserFriendlyError(code, getTranslation('errorOperationSuccess'), 'NONE', requestId);
        }

        // Authentication errors (2xxxx): redirect to login
        if (code >= 20000 && code < 30000) {
            return new UserFriendlyError(
                code,
                code === ApiCode.NO_PERMISSION
                    ? getTranslation('errorNoPermission')
                    : getTranslation('errorLoginExpired'),
                'REDIRECT_LOGIN',
                requestId
            );
        }

        // Business logic error handling
        switch (code) {
            // User related
            case ApiCode.USER_ALREADY_EXISTS:
                return new UserFriendlyError(
                    code,
                    getTranslation('errorUserAlreadyExists'),
                    'SHOW_MESSAGE',
                    requestId
                );
            case ApiCode.USER_NOT_EXIST:
            case ApiCode.USER_PASSWORD_INCORRECT:
                return new UserFriendlyError(
                    code,
                    getTranslation('errorUserNotExistOrPasswordIncorrect'),
                    'SHOW_MESSAGE',
                    requestId
                );

            // AI/LLM configuration
            case ApiCode.LLM_CONFIG_INVALID:
            case ApiCode.LLM_API_KEY_INVALID:
                return new UserFriendlyError(
                    code,
                    getTranslation('errorLLMConfigInvalid'),
                    'NOTIFY',
                    requestId
                );

            // Resume and interview
            case ApiCode.RESUME_NOT_EXIST:
                return new UserFriendlyError(
                    code,
                    getTranslation('errorResumeNotExist'),
                    'SHOW_MESSAGE',
                    requestId
                );
            case ApiCode.INTERVIEW_CANNOT_TERMINATE:
                return new UserFriendlyError(
                    code,
                    getTranslation('errorInterviewCannotTerminate'),
                    'SHOW_MESSAGE',
                    requestId
                );

            // File related
            case ApiCode.FILE_NOT_EXIST:
                return new UserFriendlyError(
                    code,
                    getTranslation('errorFileNotExist'),
                    'SHOW_MESSAGE',
                    requestId
                );
            case ApiCode.UNKNOWN_FILE_TYPE:
                return new UserFriendlyError(
                    code,
                    getTranslation('errorUnsupportedFileType'),
                    'SHOW_MESSAGE',
                    requestId
                );

            // System errors
            case ApiCode.INTERNAL_ERROR:
                return new UserFriendlyError(
                    code,
                    getTranslation('errorSystemBusy'),
                    'RETRY',
                    requestId
                );

            // Default fallback
            default:
                return new UserFriendlyError(
                    code,
                    message || getTranslation('errorRequestFailed'),
                    'SHOW_MESSAGE',
                    requestId
                );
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
        console.log('baseurl: ' + this.baseURL + ", token: " + this.authToken)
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

            // Throw the UserFriendlyError so BaseService can handle it properly
            throw error;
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
            if (error instanceof UserFriendlyError) {
                throw error;
            }
            throw new UserFriendlyError(
                10001,
                getTranslation('errorRequestFailed'),
                'SHOW_MESSAGE',
                ''
            );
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
    type: 'chunk' | 'control';
    content: string;
}

// SSEClient class for Server-Sent Events
export class SSEClient {
    private abortController: AbortController | null = null;
    private baseURL: string;

    constructor(baseURL: string = '/jobflux-service') {
        this.baseURL = baseURL;
    }

    // 使用 fetch 替代 EventSource 以支持 Authorization Header
    async startInterviewChat(
        interviewId: string,
        fileId: string,
        token: string,
        onMessage: (data: string) => void,
        onComplete: () => void,
        onError: (error: Error) => void,
        onControl?: (data: string) => void
    ): Promise<void> {
        // 1. 断开之前的连接
        this.disconnect();

        // 2. 创建新的 AbortController 用于手动停止请求
        this.abortController = new AbortController();

        const url = `${this.baseURL}/cognitive/interviews/${interviewId}/chat?user_audio_file_id=${fileId}`;

        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'text/event-stream',
                },
                signal: this.abortController.signal,
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            if (!response.body) {
                throw new Error('Response body is null');
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = ''; // 缓冲区，用于处理被切断的行

            // 3. 循环读取流数据
            while (true) {
                const { value, done } = await reader.read();
                if (done) {
                    onComplete();
                    break;
                }

                // 解码当前 chunk 并加入缓冲区
                buffer += decoder.decode(value, { stream: true });

                // 按 SSE 规范的换行符分隔（通常是 \n\n 或 \n）
                const parts = buffer.split('\n\n');
                buffer = parts.pop() || ''; // 最后一部分可能不完整，留到下次处理

                for (const part of parts) {
                    this.parseSSEPart(part, onMessage, onComplete, onControl);
                }
            }
        } catch (error: any) {
            if (error.name === 'AbortError') {
                console.log('SSE connection aborted by user');
            } else {
                onError(error instanceof Error ? error : new Error('SSE connection error'));
            }
            this.disconnect();
        }
    }

    /**
     * 解析 SSE 数据段
     * 假设后端格式为标准的 data: ... 或者你代码中定义的 type/content 结构
     */
    private parseSSEPart(
        part: string,
        onMessage: (data: string) => void,
        onComplete: () => void,
        onControl?: (data: string) => void
    ): void {
        const lines = part.split('\n');
        let eventName = '';
        let dataLines: string[] = []; // 1. 使用数组收集所有 data 行

        for (let line of lines) {
            // 兼容可能存在的 \r (如果后端是 \r\n 换行)
            if (line.endsWith('\r')) {
                line = line.slice(0, -1);
            }

            if (line.startsWith('event:')) {
                eventName = line.substring(6).trim();
            } else if (line.startsWith('data:')) {
                // 2. SSE 规范：截取 data: 后面的内容
                let content = line.substring(5);
                // 如果紧跟了一个空格，则忽略这一个空格
                if (content.startsWith(' ')) {
                    content = content.substring(1);
                }
                dataLines.push(content); // 追加到数组中，而不是覆盖
            }
        }

        // 3. 如果没有 data，直接返回
        if (dataLines.length === 0) return;

        // 4. SSE 规范：多个 data 行使用换行符 \n 拼接
        const dataContent = dataLines.join('\n');

        if (eventName === 'chunk' && dataContent) {
            // 5. 修复正则：使用 [\s\S]* 替代 .* 以匹配包含换行符的多行字符串
            const cleanContent = dataContent.replace(/^"([\s\S]*)"$/, '$1');
            onMessage(cleanContent);
        } else if (eventName === 'control' && dataContent && onControl) {
            const cleanContent = dataContent.replace(/^"([\s\S]*)"$/, '$1');
            onControl(cleanContent);
        }
    }

    // 断开连接：通过终止 fetch 请求实现
    disconnect(): void {
        if (this.abortController) {
            this.abortController.abort();
            this.abortController = null;
        }
    }

    // 检查是否正在连接（AbortController 存在代表正在请求中）
    isConnected(): boolean {
        return this.abortController !== null;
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
        if (error.message && (error.message.includes('系统繁忙') || error.message.includes('System is busy'))) {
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

