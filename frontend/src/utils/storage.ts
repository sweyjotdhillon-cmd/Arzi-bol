export type LlmProvider = 'gemini' | 'openai' | 'anthropic' | 'openrouter';

export const DEFAULT_LLM_PROVIDER: LlmProvider = 'gemini';

export const DEFAULT_MODEL_BY_PROVIDER: Record<LlmProvider, string> = {
  gemini: 'gemini-3.1-flash-lite',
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
      window.sessionStorage.setItem(API_STORAGE_KEYS.sarvam, settings.sarvamKey);
    } else {
      window.sessionStorage.removeItem(API_STORAGE_KEYS.sarvam);
    }

    window.sessionStorage.setItem(
      API_STORAGE_KEYS.llmProvider,
      settings.llmProvider
    );
    window.sessionStorage.setItem(API_STORAGE_KEYS.llmModel, settings.llmModel);

    if (settings.llmApiKey) {
      window.sessionStorage.setItem(
        API_STORAGE_KEYS.llmApiKey,
        settings.llmApiKey
      );
    } else {
      window.sessionStorage.removeItem(API_STORAGE_KEYS.llmApiKey);
    }

    window.sessionStorage.removeItem(API_STORAGE_KEYS.gemini);
    window.sessionStorage.removeItem(API_STORAGE_KEYS.geminiModel);

    // Ensure no legacy BYOK keys remain in persistent localStorage
    try {
      window.localStorage.removeItem(API_STORAGE_KEYS.sarvam);
      window.localStorage.removeItem(API_STORAGE_KEYS.llmApiKey);
      window.localStorage.removeItem(API_STORAGE_KEYS.gemini);
    } catch {
      // Ignore localStorage cleanup errors
    }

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
 * Loads user-provided API keys and LLM provider/model preferences strictly from browser sessionStorage.
 */
export function loadStoredApiSettings(): StoredApiSettings {
  if (useInMemoryFallback) {
    return { ...inMemorySettingsFallback };
  }
  try {
    const sarvamKey =
      window.sessionStorage.getItem(API_STORAGE_KEYS.sarvam)?.trim() ?? '';
    const llmProvider = normalizeLlmProvider(
      window.sessionStorage.getItem(API_STORAGE_KEYS.llmProvider)
    );
    const llmApiKey =
      window.sessionStorage.getItem(API_STORAGE_KEYS.llmApiKey)?.trim() ||
      window.sessionStorage.getItem(API_STORAGE_KEYS.gemini)?.trim() ||
      '';
    const llmModel =
      window.sessionStorage.getItem(API_STORAGE_KEYS.llmModel)?.trim() ||
      window.sessionStorage.getItem(API_STORAGE_KEYS.geminiModel)?.trim() ||
      DEFAULT_MODEL_BY_PROVIDER[llmProvider];

    return { sarvamKey, llmProvider, llmApiKey, llmModel };
  } catch {
    return { ...inMemorySettingsFallback };
  }
}

/**
 * Finding B3-2 / 3.1 / 8.1: Clears all stored BYOK API keys and resets provider/model
 * preferences from sessionStorage, any legacy localStorage entries, and the in-memory fallback.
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
    window.sessionStorage.removeItem(API_STORAGE_KEYS.sarvam);
    window.sessionStorage.removeItem(API_STORAGE_KEYS.llmProvider);
    window.sessionStorage.removeItem(API_STORAGE_KEYS.llmApiKey);
    window.sessionStorage.removeItem(API_STORAGE_KEYS.llmModel);
    window.sessionStorage.removeItem(API_STORAGE_KEYS.gemini);
    window.sessionStorage.removeItem(API_STORAGE_KEYS.geminiModel);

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
