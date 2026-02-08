// Configuration Service for LLM provider management
import { basicServiceAPIClient } from '@shared/services/api';
import { BaseService } from '@shared/services/base-service';
import { ErrorManager } from '@shared/services/error-handling';

// LLM Configuration types
export interface LLMConfiguration {
    type: number; // 1: 通用文本模型, 2: 语音识别/音频模型
    provider: number;
    model: string;
    base_url: string;
    api_key: string; // 脱敏处理，显示为 sk-****xxxx
}

export interface LLMConfigurationRequest {
    type: number;
    provider: number;
    model: string;
    base_url: string;
    api_key: string;
}

export interface LLMPingResult {
    type: number;
    success: boolean;
    reason: string;
}

/**
 * ConfigurationService handles LLM provider configuration management
 */
export class ConfigurationService extends BaseService {
    constructor(errorManager?: ErrorManager | null) {
        super(errorManager);
    }

    /**
     * Get current LLM provider configurations
     * @returns Array of LLM configurations
     */
    async getLLMConfigurations(): Promise<LLMConfiguration[]> {
        return await this.handleAPICall(
            () => basicServiceAPIClient.get<LLMConfiguration[]>('/configurations/llm'),
            'config-llm-get'
        );
    }

    /**
     * Update LLM provider configuration
     * @param config - LLM configuration data
     * @returns void
     */
    async updateLLMConfiguration(config: LLMConfigurationRequest): Promise<void> {
        await this.handleAPICall(
            () => basicServiceAPIClient.put<void>('/configurations/llm', config),
            'config-llm-update'
        );
    }

    /**
     * Test LLM provider connection (ping)
     * @returns Array of ping results for all configured LLM types
     */
    async pingLLMProviders(): Promise<LLMPingResult[]> {
        return await this.handleAPICall(
            () => basicServiceAPIClient.post<LLMPingResult[]>('/configurations/llm/ping'),
            'config-llm-ping'
        );
    }

    /**
     * Get configuration for a specific LLM type
     * @param type - LLM type (1: 通用文本模型, 2: 语音识别/音频模型)
     * @returns LLM configuration or null if not found
     */
    async getLLMConfigurationByType(type: number): Promise<LLMConfiguration | null> {
        const configurations = await this.getLLMConfigurations();
        return configurations.find(config => config.type === type) || null;
    }

    /**
     * Test connection for a specific LLM type
     * @param type - LLM type to test
     * @returns Ping result for the specified type
     */
    async pingLLMProviderByType(type: number): Promise<LLMPingResult | null> {
        const results = await this.pingLLMProviders();
        return results.find(result => result.type === type) || null;
    }

    /**
     * Check if LLM configuration is valid for a specific type
     * @param type - LLM type to check
     * @returns true if configuration exists and is valid
     */
    async isLLMConfigurationValid(type: number): Promise<boolean> {
        try {
            const config = await this.getLLMConfigurationByType(type);
            if (!config) {
                return false;
            }

            const pingResult = await this.pingLLMProviderByType(type);
            return pingResult?.success || false;
        } catch (error) {
            console.error(`Failed to validate LLM configuration for type ${type}:`, error);
            return false;
        }
    }

    /**
     * Get all LLM types that are currently configured and working
     * @returns Array of working LLM type numbers
     */
    async getWorkingLLMTypes(): Promise<number[]> {
        try {
            const pingResults = await this.pingLLMProviders();
            return pingResults
                .filter(result => result.success)
                .map(result => result.type);
        } catch (error) {
            console.error('Failed to get working LLM types:', error);
            return [];
        }
    }
}

// Create singleton instance
export const configurationService = new ConfigurationService();
