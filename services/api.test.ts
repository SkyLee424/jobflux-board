// Basic tests for API client functionality

import { APIClient, SSEClient, APIErrorHandler, ApiCode } from './api';

describe('APIClient', () => {
    let client: APIClient;

    beforeEach(() => {
        client = new APIClient('/test-api');
        localStorage.clear();
    });

    test('should create instance with default base URL', () => {
        const defaultClient = new APIClient();
        expect(defaultClient).toBeInstanceOf(APIClient);
    });

    test('should set and get token', () => {
        const token = 'test-token-123';
        client.setToken(token);
        expect(client.getToken()).toBe(token);
        expect(localStorage.getItem('access_token')).toBe(token);
    });

    test('should clear token', () => {
        client.setToken('test-token');
        client.setToken(null);
        expect(client.getToken()).toBeNull();
        expect(localStorage.getItem('access_token')).toBeNull();
    });

    test('should load token from localStorage on init', () => {
        localStorage.setItem('access_token', 'stored-token');
        const newClient = new APIClient('/test-api');
        expect(newClient.getToken()).toBe('stored-token');
    });
});

describe('SSEClient', () => {
    let client: SSEClient;

    beforeEach(() => {
        client = new SSEClient('/test-api');
    });

    test('should create instance', () => {
        expect(client).toBeInstanceOf(SSEClient);
    });

    test('should not be connected initially', () => {
        expect(client.isConnected()).toBe(false);
    });

    test('should disconnect safely when not connected', () => {
        expect(() => client.disconnect()).not.toThrow();
    });
});

describe('APIErrorHandler', () => {
    test('should handle success response', () => {
        const response = {
            code: ApiCode.SUCCESS,
            message: 'success',
            data: {},
            request_id: 'req-123',
        };
        const error = APIErrorHandler.handle(response);
        expect(error.action).toBe('NONE');
        expect(error.code).toBe(ApiCode.SUCCESS);
    });

    test('should handle authentication errors', () => {
        const response = {
            code: ApiCode.TOKEN_EXPIRED,
            message: 'token expired',
            data: null,
            request_id: 'req-123',
        };
        const error = APIErrorHandler.handle(response);
        expect(error.action).toBe('REDIRECT_LOGIN');
        expect(error.message).toContain('登录已失效');
    });

    test('should handle user not exist error', () => {
        const response = {
            code: ApiCode.USER_NOT_EXIST,
            message: 'user not found',
            data: null,
            request_id: 'req-123',
        };
        const error = APIErrorHandler.handle(response);
        expect(error.action).toBe('SHOW_MESSAGE');
        expect(error.message).toContain('用户名或密码错误');
    });

    test('should handle system error with retry', () => {
        const response = {
            code: ApiCode.INTERNAL_ERROR,
            message: 'internal error',
            data: null,
            request_id: 'req-123',
        };
        const error = APIErrorHandler.handle(response);
        expect(error.action).toBe('RETRY');
        expect(error.message).toContain('系统繁忙');
    });

    test('should handle unknown error codes', () => {
        const response = {
            code: 99999,
            message: 'unknown error',
            data: null,
            request_id: 'req-123',
        };
        const error = APIErrorHandler.handle(response);
        expect(error.action).toBe('SHOW_MESSAGE');
        expect(error.message).toBe('unknown error');
    });
});
