import React, { useState, useEffect, useRef } from "react";
import {
  ChevronLeft,
  Cog,
  Server,
  Mic,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "@/App";
import {
  configurationService,
  type LLMConfiguration,
  type LLMConfigurationRequest,
} from "@features/configuration/services/configuration-service";

interface ConfigurationManagementProps {}

const ConfigurationManagement: React.FC<ConfigurationManagementProps> = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [configurations, setConfigurations] = useState<LLMConfiguration[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResults, setTestResults] = useState<{
    [key: number]: { success: boolean; reason: string };
  }>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showApiKeys, setShowApiKeys] = useState<{ [key: number]: boolean }>(
    {},
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<{
    [key: number]: boolean;
  }>({});

  // Form state for each model type
  const [formData, setFormData] = useState<{
    [key: number]: LLMConfigurationRequest;
  }>({
    1: { type: 1, provider: 1, model: "", base_url: "", api_key: "" },
    2: { type: 2, provider: 1, model: "", base_url: "", api_key: "" },
  });

  // Original configurations for comparison
  const [originalConfigs, setOriginalConfigs] = useState<{
    [key: number]: LLMConfigurationRequest;
  }>({
    1: { type: 1, provider: 1, model: "", base_url: "", api_key: "" },
    2: { type: 2, provider: 1, model: "", base_url: "", api_key: "" },
  });

  // Provider options mapping
  const providerOptions = [
    { value: 1, label: "Gemini" },
    { value: 2, label: "OpenAI" },
    { value: 3, label: "Qwen" },
    { value: 4, label: "Ollama" },
  ];

  // Default base URLs for each provider
  const defaultBaseUrls: { [key: number]: string } = {
    1: "https://generativelanguage.googleapis.com",
    2: "https://api.openai.com/v1",
    3: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    4: "http://localhost:11434",
  };

  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    loadConfigurations();
  }, []);

  const loadConfigurations = async (preserveUnsaved = false) => {
    try {
      setIsLoading(true);
      setError(null);
      const configs = await configurationService.getLLMConfigurations();
      setConfigurations(configs);

      // Initialize form data with existing configurations
      const newFormData = { ...formData };
      const newOriginalConfigs = { ...originalConfigs };
      configs.forEach((config) => {
        const configData = {
          type: config.type,
          provider: config.provider,
          model: config.model,
          base_url: config.base_url,
          api_key: config.api_key,
        };
        // Only update if not preserving unsaved changes, or if there are no unsaved changes for this type
        if (!preserveUnsaved || !hasUnsavedChanges[config.type]) {
          newFormData[config.type] = configData;
        }
        newOriginalConfigs[config.type] = { ...configData };
      });
      setFormData(newFormData);
      setOriginalConfigs(newOriginalConfigs);

      // Reset unsaved changes state only if not preserving
      if (!preserveUnsaved) {
        setHasUnsavedChanges({});
      }
    } catch (err) {
      console.error("Failed to load configurations:", err);
      setError(err instanceof Error ? err.message : t.loadingConfiguration);
    } finally {
      setIsLoading(false);
    }
  };

  const getProviderName = (providerValue: number): string => {
    const mapping: { [key: number]: string } = {
      1: "Gemini",
      2: "OpenAI",
      3: "Qwen",
      4: "Ollama",
    };
    return mapping[providerValue] || "Gemini";
  };

  const handleInputChange = (
    type: number,
    field: keyof LLMConfigurationRequest,
    value: string | number,
  ) => {
    const updates: Partial<LLMConfigurationRequest> = { [field]: value };

    // When provider changes, auto-fill base_url if it's empty
    if (field === "provider" && typeof value === "number") {
      const currentBaseUrl = formData[type].base_url;
      if (!currentBaseUrl || currentBaseUrl === "") {
        updates.base_url = defaultBaseUrls[value] || "";
      }
    }

    setFormData((prev) => ({
      ...prev,
      [type]: {
        ...prev[type],
        ...updates,
      },
    }));

    // Check if this change makes the config different from original
    const updatedConfig = {
      ...formData[type],
      [field]: value,
    };

    const original = originalConfigs[type];
    const hasChanges =
      updatedConfig.provider !== original.provider ||
      updatedConfig.model !== original.model ||
      updatedConfig.base_url !== original.base_url ||
      updatedConfig.api_key !== original.api_key;

    setHasUnsavedChanges((prev) => ({
      ...prev,
      [type]: hasChanges,
    }));

    // Clear previous test results when configuration changes
    setTestResults({});
  };

  const handleSaveConfiguration = async (type: number) => {
    try {
      setIsSaving(true);
      setError(null);
      setSuccess(null);

      const config = formData[type];
      // Use default base_url if not provided
      const configToSave = {
        ...config,
        base_url: config.base_url || defaultBaseUrls[config.provider] || "",
      };
      await configurationService.updateLLMConfiguration(configToSave);

      setSuccess(t.configurationSaved);
      setTimeout(() => setSuccess(null), 3000);

      // Update original config to match saved config
      setOriginalConfigs((prev) => ({
        ...prev,
        [type]: { ...config },
      }));

      // Clear unsaved changes flag for this type
      setHasUnsavedChanges((prev) => ({
        ...prev,
        [type]: false,
      }));

      // Reload configurations to get updated data, but preserve unsaved changes in other forms
      await loadConfigurations(true);
    } catch (err) {
      console.error("Failed to save configuration:", err);
      setError(err instanceof Error ? err.message : t.configurationError);
    } finally {
      setIsSaving(false);
    }
  };

  // Check if there are any unsaved changes
  const hasAnyUnsavedChanges = Object.values(hasUnsavedChanges).some(Boolean);

  const handleTestConnection = async () => {
    try {
      setIsTesting(true);
      setError(null);

      const results = await configurationService.pingLLMProviders();
      const newTestResults: {
        [key: number]: { success: boolean; reason: string };
      } = {};

      results.forEach((result) => {
        newTestResults[result.type] = {
          success: result.success,
          reason: result.reason,
        };
      });

      setTestResults(newTestResults);
    } catch (err) {
      console.error("Failed to test connections:", err);
      setError(err instanceof Error ? err.message : "Connection test failed");
    } finally {
      setIsTesting(false);
    }
  };

  const toggleApiKeyVisibility = (type: number) => {
    setShowApiKeys((prev) => ({
      ...prev,
      [type]: !prev[type],
    }));
  };

  const renderConfigurationForm = (
    type: number,
    title: string,
    icon: React.ReactNode,
  ) => {
    const config = formData[type];
    const testResult = testResults[type];
    const isApiKeyVisible = showApiKeys[type];
    const hasChanges = hasUnsavedChanges[type];

    return (
      <div
        key={type}
        className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 shadow-md transition-all"
      >
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center">
            {icon}
          </div>
          <h3 className="text-xl font-bold dark:text-white">{title}</h3>
          {hasChanges && (
            <div className="ml-auto">
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-orange-100 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 text-xs font-medium">
                <AlertCircle className="w-3 h-3" />
                {t.unsavedChanges}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {/* Provider Selection */}
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">
              {t.provider}
            </label>
            <select
              value={config.provider}
              onChange={(e) =>
                handleInputChange(type, "provider", parseInt(e.target.value))
              }
              className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 focus:border-blue-500 outline-none text-sm dark:text-white transition-all shadow-sm"
            >
              {providerOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Model */}
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">
              {t.model}
            </label>
            <input
              type="text"
              value={config.model}
              onChange={(e) => handleInputChange(type, "model", e.target.value)}
              placeholder="gpt-4-turbo"
              className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 focus:border-blue-500 outline-none text-sm dark:text-white transition-all shadow-sm"
            />
          </div>

          {/* Base URL */}
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">
              {t.baseUrl}
            </label>
            <input
              type="url"
              value={config.base_url}
              onChange={(e) =>
                handleInputChange(type, "base_url", e.target.value)
              }
              placeholder={`default: ${defaultBaseUrls[config.provider] || "https://api.openai.com/v1"}`}
              className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 focus:border-blue-500 outline-none text-sm dark:text-white transition-all shadow-sm"
            />
          </div>

          {/* API Key */}
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">
              {t.apiKey}
            </label>
            <div className="relative">
              <input
                type={isApiKeyVisible ? "text" : "password"}
                value={config.api_key}
                onChange={(e) =>
                  handleInputChange(type, "api_key", e.target.value)
                }
                placeholder="sk-..."
                className="w-full px-4 py-3 pr-12 rounded-xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 focus:border-blue-500 outline-none text-sm dark:text-white transition-all shadow-sm"
              />
              <button
                type="button"
                onClick={() => toggleApiKeyVisibility(type)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                {isApiKeyVisible ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Test Result */}
          {testResult && (
            <div
              className={`p-4 rounded-xl border flex items-center gap-3 text-sm font-medium ${
                testResult.success
                  ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-500/20 text-green-600 dark:text-green-400"
                  : "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400"
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
              {testResult.success
                ? t.connectionSuccess
                : `${t.connectionFailed}: ${testResult.reason}`}
            </div>
          )}

          {/* Save Button */}
          <div className="pt-4">
            <button
              onClick={() => handleSaveConfiguration(type)}
              disabled={isSaving || !config.model || !config.api_key}
              className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xl ${
                hasChanges
                  ? "bg-orange-500 hover:bg-orange-600 text-white hover:scale-[1.02] active:scale-[0.98]"
                  : "bg-black dark:bg-white text-white dark:text-black hover:scale-[1.02] active:scale-[0.98]"
              }`}
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Cog className="w-4 h-4" />
              )}
              {isSaving
                ? t.savingConfiguration
                : hasChanges
                  ? t.saveChanges
                  : t.saveConfiguration}
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="w-full max-w-7xl mx-auto py-10 px-6 md:px-10 space-y-8 animate-in fade-in duration-500">
        <div className="flex items-center justify-center py-20">
          <div className="flex items-center gap-3 text-gray-400">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="text-lg font-medium">
              {t.loadingConfiguration}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto py-10 px-6 md:px-10 space-y-8 animate-in fade-in duration-500">
      <div className="space-y-6">
        <button
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-sm font-bold text-gray-400 hover:text-black dark:hover:text-white transition-colors group"
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          {t.back}
        </button>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight dark:text-white">
              {t.configurationManagement}
            </h1>
            <p className="text-gray-400 text-sm font-medium mt-1 uppercase tracking-widest">
              {t.llmConfigurationSub}
            </p>
          </div>
        </div>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-500/10 rounded-2xl flex items-center gap-3 text-red-600 dark:text-red-400 text-sm font-medium animate-in slide-in-from-top-2">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-500/10 rounded-2xl flex items-center gap-3 text-green-600 dark:text-green-400 text-sm font-medium animate-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4" />
          {success}
        </div>
      )}

      {/* Configuration Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {renderConfigurationForm(
          1,
          t.generalModel,
          <Server className="w-5 h-5 text-blue-500" />,
        )}
        {renderConfigurationForm(
          2,
          t.audioModel,
          <Mic className="w-5 h-5 text-blue-500" />,
        )}
      </div>

      {/* Global Test Connection Button */}
      <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 shadow-md">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-green-500/10 rounded-xl flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5 text-green-500" />
          </div>
          <h3 className="text-xl font-bold dark:text-white">
            {t.testConnection}
          </h3>
        </div>

        <p className="text-gray-600 dark:text-gray-400 text-sm mb-6">
          {t.testConnectionDescription || "测试所有已配置的模型连接状态"}
        </p>

        <button
          onClick={handleTestConnection}
          disabled={
            isTesting ||
            hasAnyUnsavedChanges ||
            (!formData[1].api_key && !formData[2].api_key)
          }
          className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-green-500 hover:bg-green-600 text-white font-bold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
        >
          {isTesting ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <CheckCircle2 className="w-5 h-5" />
          )}
          {isTesting
            ? t.testingConnection || "正在测试连接..."
            : t.testAllConnections || "测试所有连接"}
        </button>

        {hasAnyUnsavedChanges && (
          <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-500/20 rounded-xl flex items-center gap-2 text-yellow-600 dark:text-yellow-400 text-sm">
            <AlertCircle className="w-4 h-4" />
            {t.saveAllChangesBeforeTest}
          </div>
        )}
      </div>
    </div>
  );
};

export default ConfigurationManagement;
