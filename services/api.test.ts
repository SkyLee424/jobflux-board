// Basic tests for API client functionality

import { describe, it, expect, beforeEach } from 'vitest';
import { APIClient, SSEClient, APIErrorHandler, ApiCode } from './api';

describe('APIClient', () => {
    let client: APIClient;

    beforeEach(() => {
        client = new APIClient('/test-api');
        localStorage.clear();
    });

    it('should create instance with default base URL', () => {
        const defaultClient = new APIClient();
        expect(defaultClient).toBeInstanceOf(APIClient);
    });

    it('should set and get token', () => {
        const token = 'test-token-123';
        client.setToken(token);
        expect(client.getToken()).toBe(token);
        expect(localStorage.getItem('access_token')).toBe(token);
    });

    it('should clear token', () => {
        client.setToken('test-token');
        client.setToken(null);
        expect(client.getToken()).toBeNull();
        expect(localStorage.getItem('access_token')).toBeNull();
    });

    it('should load token from localStorage on init', () => {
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

    it('should create instance', () => {
        expect(client).toBeInstanceOf(SSEClient);
    });

    it('should not be connected initially', () => {
        expect(client.isConnected()).toBe(false);
    });

    it('should disconnect safely when not connected', () => {
        expect(() => client.disconnect()).not.toThrow();
    });
});

describe('APIErrorHandler', () => {
    it('should handle success response', () => {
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

    it('should handle authentication errors', () => {
        const response = {
            code: ApiCode.TOKEN_EXPIRED,
            message: 'token expired',
            data: null,
            request_id: 'req-123',
        };
        const error = APIErrorHandler.handle(response);
        expect(error.action).toBe('SHOW_MESSAGE');
        expect(error.message).toBeTruthy(); // Check message exists
    });

    it('should handle user not exist error', () => {
        const response = {
            code: ApiCode.USER_NOT_EXIST,
            message: 'user not found',
            data: null,
            request_id: 'req-123',
        };
        const error = APIErrorHandler.handle(response);
        expect(error.action).toBe('SHOW_MESSAGE');
        expect(error.message).toBeTruthy(); // Check message exists
    });

    it('should handle system error with retry', () => {
        const response = {
            code: ApiCode.INTERNAL_ERROR,
            message: 'internal error',
            data: null,
            request_id: 'req-123',
        };
        const error = APIErrorHandler.handle(response);
        expect(error.action).toBe('RETRY');
        expect(error.message).toBeTruthy(); // Check message exists
    });

    it('should handle unknown error codes', () => {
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
