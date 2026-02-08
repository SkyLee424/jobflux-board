// API Configuration

export interface APIConfig {
    basicServiceBaseURL: string;
    cognitiveServiceBaseURL: string;
    timeout?: number;
}

// Default configuration using nginx proxy paths
const DEFAULT_CONFIG: APIConfig = {
    basicServiceBaseURL: '/apis/basic',
    cognitiveServiceBaseURL: '/apis/cognitive',
    timeout: 30000, // 30 seconds
};

// Global configuration state
let globalConfig: APIConfig = { ...DEFAULT_CONFIG };

/**
 * Get current API configuration
 */
export const getAPIConfig = (): APIConfig => {
    return { ...globalConfig };
};

/**
 * Update API configuration
 * @param config - Partial configuration to update
 */
export const setAPIConfig = (config: Partial<APIConfig>): void => {
    globalConfig = {
        ...globalConfig,
        ...config,
    };
};

/**
 * Reset API configuration to defaults
 */
export const resetAPIConfig = (): void => {
    globalConfig = { ...DEFAULT_CONFIG };
};

/**
 * Load configuration from environment variables
 */
export const loadConfigFromEnv = (): void => {
    if (typeof window !== 'undefined') {
        const envBasicServiceBaseURL = (window as any).ENV?.VITE_API_BASIC_SERVICE_BASE_URL ||
            import.meta.env?.VITE_API_BASIC_SERVICE_BASE_URL;

        const envCognitiveServiceBaseURL = (window as any).ENV?.VITE_API_COGNITIVE_SERVICE_BASE_URL ||
            import.meta.env?.VITE_API_COGNITIVE_SERVICE_BASE_URL;

        const envTimeout = (window as any).ENV?.VITE_API_TIMEOUT ||
            import.meta.env?.VITE_API_TIMEOUT;

        if (envBasicServiceBaseURL) {
            globalConfig.basicServiceBaseURL = envBasicServiceBaseURL;
        }

        if (envCognitiveServiceBaseURL) {
            globalConfig.cognitiveServiceBaseURL = envCognitiveServiceBaseURL;
        }

        if (envTimeout) {
            globalConfig.timeout = parseInt(envTimeout, 10);
        }
    }
};

// Auto-load configuration on module import
loadConfigFromEnv();
