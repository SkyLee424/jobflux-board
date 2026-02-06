// Unit tests for BaseService
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BaseService } from './base-service';
import { ErrorManager, RetryManager } from './error-handling';
import { UserFriendlyError, ApiCode } from './api';

// Mock RetryManager
const mockRetryManager = {
    createRetryState: vi.fn(),
    executeRetry: vi.fn(),
    getRetryState: vi.fn(),
    removeRetryState: vi.fn(),
    clearAll: vi.fn(),
} as unknown as RetryManager;

// Mock ErrorManager
const mockErrorManager = {
    executeAction: vi.fn(),
    getRetryManager: vi.fn().mockReturnValue(mockRetryManager),
} as unknown as ErrorManager;

// Concrete implementation of BaseService for testing
class TestService extends BaseService {
    async testAPICall<T>(apiCall: () => Promise<T>, source?: string): Promise<T> {
        return this.handleAPICall(apiCall, source);
    }
}

describe('BaseService', () => {
    let service: TestService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new TestService(mockErrorManager);
    });

    describe('handleAPICall', () => {
        it('should return result when API call succeeds', async () => {
            const mockResult = { data: 'test' };
            const apiCall = vi.fn().mockResolvedValue(mockResult);

            const result = await service.testAPICall(apiCall, 'test-source');

            expect(result).toEqual(mockResult);
            expect(apiCall).toHaveBeenCalledTimes(1);
            expect(mockErrorManager.executeAction).not.toHaveBeenCalled();
        });

        it('should handle UserFriendlyError and re-throw', async () => {
            const userFriendlyError: UserFriendlyError = {
                code: ApiCode.TOKEN_EXPIRED,
                message: 'Session expired',
                action: 'REDIRECT_LOGIN',
            };

            const apiCall = vi.fn().mockRejectedValue(userFriendlyError);

            await expect(service.testAPICall(apiCall, 'auth-login')).rejects.toThrow();
            expect(mockErrorManager.executeAction).toHaveBeenCalledWith(
                userFriendlyError,
                'auth-login'
            );
        });

        it('should handle generic Error and convert to UserFriendlyError', async () => {
            const genericError = new Error('Network error');
            const apiCall = vi.fn().mockRejectedValue(genericError);

            await expect(service.testAPICall(apiCall, 'test-source')).rejects.toThrow();
            expect(mockErrorManager.executeAction).toHaveBeenCalled();
        });

        it('should work without error manager', async () => {
            const serviceWithoutManager = new TestService(null);
            const error = new Error('Test error');
            const apiCall = vi.fn().mockRejectedValue(error);

            await expect(serviceWithoutManager.testAPICall(apiCall)).rejects.toThrow('Test error');
        });

        it('should pass source parameter to error manager', async () => {
            const error: UserFriendlyError = {
                code: ApiCode.USER_NOT_EXIST,
                message: '用户不存在',
                action: 'SHOW_MESSAGE',
            };

            const apiCall = vi.fn().mockRejectedValue(error);
            const source = 'user-profile';

            await expect(service.testAPICall(apiCall, source)).rejects.toThrow();
            expect(mockErrorManager.executeAction).toHaveBeenCalledWith(error, source);
        });
    });

    describe('setErrorManager', () => {
        it('should update error manager instance', () => {
            const newManager = {} as ErrorManager;
            service.setErrorManager(newManager);

            expect(service.getErrorManager()).toBe(newManager);
        });

        it('should allow setting null error manager', () => {
            service.setErrorManager(null);

            expect(service.getErrorManager()).toBeNull();
        });
    });

    describe('getErrorManager', () => {
        it('should return current error manager', () => {
            expect(service.getErrorManager()).toBe(mockErrorManager);
        });
    });

    describe('error handling with different error types', () => {
        it('should handle authentication errors', async () => {
            const authError: UserFriendlyError = {
                code: ApiCode.TOKEN_INVALID,
                message: 'Token 无效',
                action: 'REDIRECT_LOGIN',
            };

            const apiCall = vi.fn().mockRejectedValue(authError);

            await expect(service.testAPICall(apiCall, 'auth')).rejects.toThrow();
            expect(mockErrorManager.executeAction).toHaveBeenCalledWith(authError, 'auth');
        });

        it('should handle business logic errors', async () => {
            const businessError: UserFriendlyError = {
                code: ApiCode.USER_ALREADY_EXISTS,
                message: '用户已存在',
                action: 'SHOW_MESSAGE',
            };

            const apiCall = vi.fn().mockRejectedValue(businessError);

            await expect(service.testAPICall(apiCall, 'register')).rejects.toThrow();
            expect(mockErrorManager.executeAction).toHaveBeenCalledWith(
                businessError,
                'register'
            );
        });

        it('should handle system errors', async () => {
            const systemError: UserFriendlyError = {
                code: ApiCode.INTERNAL_ERROR,
                message: 'System busy',
                action: 'RETRY',
            };

            const apiCall = vi.fn().mockRejectedValue(systemError);

            await expect(service.testAPICall(apiCall, 'api-call')).rejects.toThrow();
            expect(mockErrorManager.executeAction).toHaveBeenCalledWith(
                systemError,
                'api-call'
            );
        });

        it('should handle configuration errors', async () => {
            const configError: UserFriendlyError = {
                code: ApiCode.LLM_CONFIG_INVALID,
                message: 'AI configuration error',
                action: 'NOTIFY',
            };

            const apiCall = vi.fn().mockRejectedValue(configError);

            await expect(service.testAPICall(apiCall, 'config')).rejects.toThrow();
            expect(mockErrorManager.executeAction).toHaveBeenCalledWith(configError, 'config');
        });
    });

    describe('error manager fallback', () => {
        it('should use ErrorManager.getInstance() when no manager provided', () => {
            const staticManager = {} as ErrorManager;
            ErrorManager.setInstance(staticManager);

            const serviceWithoutManager = new TestService();

            expect(serviceWithoutManager.getErrorManager()).toBe(staticManager);
        });
    });
});
