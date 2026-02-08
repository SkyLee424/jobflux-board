// Tests for Configuration Service functionality

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ConfigurationService } from './configuration-service';
import { basicServiceAPIClient } from '@shared/services/api';

// Mock the API client
vi.mock('@shared/services/api', () => ({
    basicServiceAPIClient: {
        get: vi.fn(),
        put: vi.fn(),
        post: vi.fn(),
    },
}));

describe('ConfigurationService', () => {
    let service: ConfigurationService;
    const mockAPIClient = basicServiceAPIClient as any;

    beforeEach(() => {
        service = new ConfigurationService();
        vi.clearAllMocks();
    });

    describe('getLLMConfigurations', () => {
        it('should fetch LLM configurations', async () => {
            const mockConfigs = [
                {
                    type: 1,
                    provider: 'openai',
                    model: 'gpt-4-turbo',
                    base_url: 'https://api.openai.com/v1',
                    api_key: 'sk-****xxxx',
                },
                {
                    type: 2,
                    provider: 'whisper',
                    model: 'whisper-1',
                    base_url: 'https://api.openai.com/v1',
                    api_key: 'sk-****yyyy',
                },
            ];

            mockAPIClient.get.mockResolvedValue(mockConfigs);

            const result = await service.getLLMConfigurations();

            expect(mockAPIClient.get).toHaveBeenCalledWith('/configurations/llm');
            expect(result).toEqual(mockConfigs);
        });
    });

    describe('updateLLMConfiguration', () => {
        it('should update LLM configuration', async () => {
            const configRequest = {
                type: 1,
                provider: 1,
                model: 'qwen-max',
                base_url: 'https://dashscope.aliyuncs.com/api/v1',
                api_key: 'sk-xxxx',
            };

            mockAPIClient.put.mockResolvedValue(undefined);

            await service.updateLLMConfiguration(configRequest);

            expect(mockAPIClient.put).toHaveBeenCalledWith('/configurations/llm', configRequest);
        });
    });

    describe('pingLLMProviders', () => {
        it('should ping LLM providers', async () => {
            const mockPingResults = [
                { type: 1, success: true, reason: '' },
                { type: 2, success: false, reason: 'Connection timeout' },
            ];

            mockAPIClient.post.mockResolvedValue(mockPingResults);

            const result = await service.pingLLMProviders();

            expect(mockAPIClient.post).toHaveBeenCalledWith('/configurations/llm/ping');
            expect(result).toEqual(mockPingResults);
        });
    });

    describe('getLLMConfigurationByType', () => {
        it('should return configuration for specific type', async () => {
            const mockConfigs = [
                { type: 1, provider: 'openai', model: 'gpt-4', base_url: 'https://api.openai.com/v1', api_key: 'sk-****xxxx' },
                { type: 2, provider: 'whisper', model: 'whisper-1', base_url: 'https://api.openai.com/v1', api_key: 'sk-****yyyy' },
            ];

            mockAPIClient.get.mockResolvedValue(mockConfigs);

            const result = await service.getLLMConfigurationByType(1);

            expect(result).toEqual(mockConfigs[0]);
        });

        it('should return null if type not found', async () => {
            const mockConfigs = [
                { type: 1, provider: 'openai', model: 'gpt-4', base_url: 'https://api.openai.com/v1', api_key: 'sk-****xxxx' },
            ];

            mockAPIClient.get.mockResolvedValue(mockConfigs);

            const result = await service.getLLMConfigurationByType(3);

            expect(result).toBeNull();
        });
    });

    describe('pingLLMProviderByType', () => {
        it('should return ping result for specific type', async () => {
            const mockPingResults = [
                { type: 1, success: true, reason: '' },
                { type: 2, success: false, reason: 'Connection timeout' },
            ];

            mockAPIClient.post.mockResolvedValue(mockPingResults);

            const result = await service.pingLLMProviderByType(2);

            expect(result).toEqual(mockPingResults[1]);
        });

        it('should return null if type not found', async () => {
            const mockPingResults = [
                { type: 1, success: true, reason: '' },
            ];

            mockAPIClient.post.mockResolvedValue(mockPingResults);

            const result = await service.pingLLMProviderByType(3);

            expect(result).toBeNull();
        });
    });

    describe('isLLMConfigurationValid', () => {
        it('should return true for valid configuration', async () => {
            const mockConfigs = [
                { type: 1, provider: 'openai', model: 'gpt-4', base_url: 'https://api.openai.com/v1', api_key: 'sk-****xxxx' },
            ];
            const mockPingResults = [
                { type: 1, success: true, reason: '' },
            ];

            mockAPIClient.get.mockResolvedValue(mockConfigs);
            mockAPIClient.post.mockResolvedValue(mockPingResults);

            const result = await service.isLLMConfigurationValid(1);

            expect(result).toBe(true);
        });

        it('should return false for invalid configuration', async () => {
            const mockConfigs = [
                { type: 1, provider: 'openai', model: 'gpt-4', base_url: 'https://api.openai.com/v1', api_key: 'sk-****xxxx' },
            ];
            const mockPingResults = [
                { type: 1, success: false, reason: 'API key invalid' },
            ];

            mockAPIClient.get.mockResolvedValue(mockConfigs);
            mockAPIClient.post.mockResolvedValue(mockPingResults);

            const result = await service.isLLMConfigurationValid(1);

            expect(result).toBe(false);
        });

        it('should return false if configuration not found', async () => {
            const mockConfigs: any[] = [];

            mockAPIClient.get.mockResolvedValue(mockConfigs);

            const result = await service.isLLMConfigurationValid(1);

            expect(result).toBe(false);
        });

        it('should handle errors gracefully', async () => {
            mockAPIClient.get.mockRejectedValue(new Error('Network error'));

            const result = await service.isLLMConfigurationValid(1);

            expect(result).toBe(false);
        });
    });

    describe('getWorkingLLMTypes', () => {
        it('should return working LLM types', async () => {
            const mockPingResults = [
                { type: 1, success: true, reason: '' },
                { type: 2, success: false, reason: 'Connection timeout' },
                { type: 3, success: true, reason: '' },
            ];

            mockAPIClient.post.mockResolvedValue(mockPingResults);

            const result = await service.getWorkingLLMTypes();

            expect(result).toEqual([1, 3]);
        });

        it('should return empty array on error', async () => {
            mockAPIClient.post.mockRejectedValue(new Error('Network error'));

            const result = await service.getWorkingLLMTypes();

            expect(result).toEqual([]);
        });
    });
});
