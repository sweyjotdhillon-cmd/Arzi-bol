export type LlmProvider = 'gemini' | 'openai' | 'anthropic' | 'openrouter';

export const DEFAULT_LLM_PROVIDER: LlmProvider = 'gemini';

export const DEFAULT_MODEL_BY_PROVIDER: Record<LlmProvider, string> = {
  gemini: 'gemini-2.5-flash',
  openai: 'gpt-4o',
  anthropic: 'claude-haiku-4-5-20251001',
  openrouter: 'google/gemini-2.5-flash',
};

export const DEFAULT_GEMINI_MODEL = DEFAULT_MODEL_BY_PROVIDER.gemini;

export const API_STORAGE_KEYS = {
  sarvam: 'arzi_bol_sarvam_api_key',
  llmProvider: 'arzi_bol_llm_provider',
  llmApiKey: 'arzi_bol_llm_api_key',
  llmModel: 'arzi_bol_llm_model',
  // Legacy keys kept for seamless backward compatibility
  gemini: 'arzi_bol_gemini_api_key',
  geminiModel: 'arzi_bol_gemini_model',
} as const;

export interface StoredApiSettings {
  sarvamKey: string;
  llmProvider: LlmProvider;
  llmApiKey: string;
  llmModel: string;
}

let inMemorySettingsFallback: StoredApiSettings = {
  sarvamKey: '',
  llmProvider: DEFAULT_LLM_PROVIDER,
  llmApiKey: '',
  llmModel: DEFAULT_MODEL_BY_PROVIDER[DEFAULT_LLM_PROVIDER],
};
let useInMemoryFallback = false;

export function saveStoredApiSettings(settings: StoredApiSettings): boolean {
  inMemorySettingsFallback = { ...settings };
  try {
    if (settings.sarvamKey) {
      window.localStorage.setItem(API_STORAGE_KEYS.sarvam, settings.sarvamKey);
    } else {
      window.localStorage.removeItem(API_STORAGE_KEYS.sarvam);
    }

    window.localStorage.setItem(
      API_STORAGE_KEYS.llmProvider,
      settings.llmProvider
    );
    window.localStorage.setItem(API_STORAGE_KEYS.llmModel, settings.llmModel);

    if (settings.llmApiKey) {
      window.localStorage.setItem(
        API_STORAGE_KEYS.llmApiKey,
        settings.llmApiKey
      );
    } else {
      window.localStorage.removeItem(API_STORAGE_KEYS.llmApiKey);
    }

    window.localStorage.removeItem(API_STORAGE_KEYS.gemini);
    window.localStorage.removeItem(API_STORAGE_KEYS.geminiModel);
    useInMemoryFallback = false;
    return true;
  } catch {
    useInMemoryFallback = true;
    return false;
  }
}

export function normalizeLlmProvider(raw: string | null | undefined): LlmProvider {
  const normalized = (raw ?? '').trim().toLowerCase();
  if (
    normalized === 'gemini' ||
    normalized === 'openai' ||
    normalized === 'anthropic' ||
    normalized === 'openrouter'
  ) {
    return normalized;
  }
  return DEFAULT_LLM_PROVIDER;
}

/**
 * Loads user-provided API keys and LLM provider/model preferences strictly from browser localStorage.
 */
export function loadStoredApiSettings(): StoredApiSettings {
  if (useInMemoryFallback) {
    return { ...inMemorySettingsFallback };
  }
  try {
    const sarvamKey =
      window.localStorage.getItem(API_STORAGE_KEYS.sarvam)?.trim() ?? '';
    const llmProvider = normalizeLlmProvider(
      window.localStorage.getItem(API_STORAGE_KEYS.llmProvider)
    );
    const llmApiKey =
      window.localStorage.getItem(API_STORAGE_KEYS.llmApiKey)?.trim() ||
      window.localStorage.getItem(API_STORAGE_KEYS.gemini)?.trim() ||
      '';
    const llmModel =
      window.localStorage.getItem(API_STORAGE_KEYS.llmModel)?.trim() ||
      window.localStorage.getItem(API_STORAGE_KEYS.geminiModel)?.trim() ||
      DEFAULT_MODEL_BY_PROVIDER[llmProvider];

    return { sarvamKey, llmProvider, llmApiKey, llmModel };
  } catch {
    return { ...inMemorySettingsFallback };
  }
}

/**
 * Finding B3-2: Clears all stored BYOK API keys and resets provider/model
 * preferences from both localStorage and the in-memory fallback.
 */
export function clearStoredApiSettings(): void {
  inMemorySettingsFallback = {
    sarvamKey: '',
    llmProvider: DEFAULT_LLM_PROVIDER,
    llmApiKey: '',
    llmModel: DEFAULT_MODEL_BY_PROVIDER[DEFAULT_LLM_PROVIDER],
  };
  useInMemoryFallback = false;
  try {
    window.localStorage.removeItem(API_STORAGE_KEYS.sarvam);
    window.localStorage.removeItem(API_STORAGE_KEYS.llmProvider);
    window.localStorage.removeItem(API_STORAGE_KEYS.llmApiKey);
    window.localStorage.removeItem(API_STORAGE_KEYS.llmModel);
    window.localStorage.removeItem(API_STORAGE_KEYS.gemini);
    window.localStorage.removeItem(API_STORAGE_KEYS.geminiModel);
  } catch {
    // Ignore storage access errors
  }
}
