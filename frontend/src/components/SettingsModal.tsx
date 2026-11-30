import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, ShieldCheck, X } from 'lucide-react';
import { useGlobalError } from './GlobalErrorState';
import {
  clearStoredApiSettings,
  loadStoredApiSettings,
  normalizeLlmProvider,
  saveStoredApiSettings,
  type LlmProvider,
} from '../utils/storage';

const MODEL_REGISTRY = {
  "Gemini": [
    "gemini-3.1-flash-lite",
    "gemini-2.5-flash",
    "gemini-2.5-pro",
    "Custom..."
  ],
  "OpenAI": [
    "gpt-4o",
    "gpt-4o-mini",
    "o3-mini",
    "o1-mini",
    "Custom..."
  ],
  "Anthropic": [
    "claude-haiku-4-5-20251001",
    "claude-sonnet-4-5-20250929",
    "Custom..."
  ],
  "OpenRouter": [
    "google/gemini-2.5-flash",
    "anthropic/claude-3.5-sonnet",
    "openai/gpt-4o",
    "meta-llama/llama-3.1-8b-instruct",
    "Custom..."
  ]
} as const;

type ModelRegistryKey = keyof typeof MODEL_REGISTRY;
const CUSTOM_MODEL_OPTION = 'Custom...';
const SAFE_MODEL_REGEX = /^[a-zA-Z0-9._:/-]+$/;

export interface ApiKeysConfig {
  sarvamApiKey: string;
  llmProvider: LlmProvider;
  llmApiKey: string;
  llmModel: string;
}

const PROVIDER_OPTIONS: ReadonlyArray<{
  value: LlmProvider;
  registryKey: ModelRegistryKey;
  label: string;
  keyPlaceholder: string;
  modelPlaceholder: string;
}> = [
  {
    value: 'gemini',
    registryKey: 'Gemini',
    label: 'Gemini',
    keyPlaceholder: 'Enter your Google Gemini API key',
    modelPlaceholder: 'e.g. gemini-3.1-flash-lite or models/gemini-3.1-flash-lite',
  },
  {
    value: 'openai',
    registryKey: 'OpenAI',
    label: 'OpenAI',
    keyPlaceholder: 'Enter your OpenAI API key (sk-...)',
    modelPlaceholder: 'e.g. gpt-4o',
  },
  {
    value: 'anthropic',
    registryKey: 'Anthropic',
    label: 'Anthropic (Claude)',
    keyPlaceholder: 'Enter your Anthropic API key (sk-ant-...)',
    modelPlaceholder: 'e.g. claude-haiku-4-5-20251001',
  },
  {
    value: 'openrouter',
    registryKey: 'OpenRouter',
    label: 'OpenRouter',
    keyPlaceholder: 'Enter your OpenRouter API key (sk-or-...)',
    modelPlaceholder: 'e.g. google/gemini-2.5-flash',
  },
];

function getProviderMeta(provider: LlmProvider) {
  return (
    PROVIDER_OPTIONS.find((opt) => opt.value === provider) ??
    PROVIDER_OPTIONS[0]
  );
}

function getModelsForProvider(provider: LlmProvider): readonly string[] {
  return MODEL_REGISTRY[getProviderMeta(provider).registryKey];
}

function isPresetModel(provider: LlmProvider, model: string): boolean {
  if (!model || model === CUSTOM_MODEL_OPTION) return false;
  return getModelsForProvider(provider).includes(model);
}

export function loadStoredApiKeys(): ApiKeysConfig {
  const { sarvamKey, llmProvider, llmApiKey, llmModel } = loadStoredApiSettings();
  return {
    sarvamApiKey: sarvamKey,
    llmProvider,
    llmApiKey,
    llmModel,
  };
}

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (config: ApiKeysConfig) => void;
}

export function SettingsModal({ isOpen, onClose, onSaved }: SettingsModalProps) {
  const { showError } = useGlobalError();
  const [sarvamApiKey, setSarvamApiKey] = useState('');
  const [llmProvider, setLlmProvider] = useState<LlmProvider>('gemini');
  const [llmApiKey, setLlmApiKey] = useState('');
  const [selectedModelOption, setSelectedModelOption] = useState<string>(
    MODEL_REGISTRY.Gemini[0]
  );
  const [customModelText, setCustomModelText] = useState('');
  const [modelError, setModelError] = useState<string | null>(null);
  const [showSarvamKey, setShowSarvamKey] = useState(false);
  const [showLlmKey, setShowLlmKey] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const closeTimeoutRef = useRef<number | null>(null);
  const customModelInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }

    const stored = loadStoredApiKeys();
    setSarvamApiKey(stored.sarvamApiKey);
    setLlmProvider(stored.llmProvider);
    setLlmApiKey(stored.llmApiKey);

    const storedModel = stored.llmModel.trim();
    const providerModels = getModelsForProvider(stored.llmProvider);
    if (storedModel && isPresetModel(stored.llmProvider, storedModel)) {
      setSelectedModelOption(storedModel);
      setCustomModelText('');
    } else if (storedModel) {
      setSelectedModelOption(CUSTOM_MODEL_OPTION);
      setCustomModelText(storedModel);
    } else {
      setSelectedModelOption(providerModels[0]);
      setCustomModelText('');
    }
    setModelError(null);
    setSavedFeedback(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const activeProviderMeta = getProviderMeta(llmProvider);
  const activeModels = getModelsForProvider(llmProvider);
  const isCustomModelSelected = selectedModelOption === CUSTOM_MODEL_OPTION;

  const handleProviderChange = (nextRaw: string) => {
    const nextProvider = normalizeLlmProvider(nextRaw);
    const nextModels = getModelsForProvider(nextProvider);
    setLlmProvider(nextProvider);
    setSelectedModelOption(nextModels[0]);
    // Immediately clear custom model text and LLM API key so they never bleed into a new provider
    setCustomModelText('');
    setLlmApiKey('');
    setModelError(null);
    setSavedFeedback(false);
  };

  const handleModelOptionChange = (nextModel: string) => {
    setSelectedModelOption(nextModel);
    setModelError(null);
    setSavedFeedback(false);
    if (nextModel !== CUSTOM_MODEL_OPTION) {
      setCustomModelText('');
    }
  };

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    const trimmedSarvam = sarvamApiKey.trim();
    const trimmedLlmKey = llmApiKey.trim();
    const sanitizedCustomModel = customModelText
      .replace(/[\r\n\t\0]/g, '')
      .trim();

    if (isCustomModelSelected && !sanitizedCustomModel) {
      const errorMsg =
        'Custom model name cannot be blank. Please enter a valid model identifier.';
      setModelError(errorMsg);
      showError(errorMsg);
      customModelInputRef.current?.focus();
      return;
    }

    if (
      isCustomModelSelected &&
      (sanitizedCustomModel.includes('..') ||
        !SAFE_MODEL_REGEX.test(sanitizedCustomModel))
    ) {
      const errorMsg =
        'Model name may only contain letters, numbers, dots, underscores, colons, slashes, and hyphens.';
      setModelError(errorMsg);
      showError(errorMsg);
      customModelInputRef.current?.focus();
      return;
    }

    const resolvedModel = isCustomModelSelected
      ? sanitizedCustomModel
      : selectedModelOption.trim();

    if (!resolvedModel || resolvedModel === CUSTOM_MODEL_OPTION) {
      const errorMsg =
        'Please enter a custom model name or select a preset model.';
      setModelError(errorMsg);
      showError(errorMsg);
      return;
    }

    const persisted = saveStoredApiSettings({
      sarvamKey: trimmedSarvam,
      llmProvider,
      llmApiKey: trimmedLlmKey,
      llmModel: resolvedModel,
    });

    const updated: ApiKeysConfig = {
      sarvamApiKey: trimmedSarvam,
      llmProvider,
      llmApiKey: trimmedLlmKey,
      llmModel: resolvedModel,
    };
    onSaved?.(updated);

    if (!persisted) {
      showError(
        'Browser storage is restricted (e.g., Private Mode or Brave Shields). Keys are active for this session only.'
      );
    }

    setSavedFeedback(true);
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
    }
    closeTimeoutRef.current = window.setTimeout(() => {
      closeTimeoutRef.current = null;
      onClose();
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="settings-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                API Configuration (Bring Your Own Key)
              </h2>
              <p className="text-xs text-slate-500">
                Stored in session storage for this tab only. Zero server-side key retention.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="space-y-4 px-5 py-5 sm:px-6">
          {/* Sarvam AI Key */}
          <div>
            <label
              htmlFor="sarvam-api-key"
              className="block text-sm font-medium text-slate-800"
            >
              Sarvam AI API Key (Speech-to-Text)
            </label>
            <div className="relative mt-1.5">
              <input
                id="sarvam-api-key"
                type={showSarvamKey ? 'text' : 'password'}
                value={sarvamApiKey}
                onChange={(e) => setSarvamApiKey(e.target.value)}
                placeholder="Enter your Sarvam AI API key"
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              <button
                type="button"
                onClick={() => setShowSarvamKey((prev) => !prev)}
                aria-label={showSarvamKey ? 'Hide Sarvam AI API Key' : 'Show Sarvam AI API Key'}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-700 focus:outline-none"
              >
                {showSarvamKey ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Used for multilingual Indian voice transcription (saaras:v4).
            </p>
          </div>

          {/* LLM Provider Dropdown */}
          <div>
            <label
              htmlFor="llm-provider"
              className="block text-sm font-medium text-slate-800"
            >
              LLM Provider
            </label>
            <select
              id="llm-provider"
              value={llmProvider}
              onChange={(e) => handleProviderChange(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              {PROVIDER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Dynamic LLM API Key */}
          <div>
            <label
              htmlFor="llm-api-key"
              className="block text-sm font-medium text-slate-800"
            >
              {activeProviderMeta.label} API Key
            </label>
            <div className="relative mt-1.5">
              <input
                id="llm-api-key"
                type={showLlmKey ? 'text' : 'password'}
                value={llmApiKey}
                onChange={(e) => setLlmApiKey(e.target.value)}
                placeholder={activeProviderMeta.keyPlaceholder}
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              <button
                type="button"
                onClick={() => setShowLlmKey((prev) => !prev)}
                aria-label={showLlmKey ? 'Hide LLM API Key' : 'Show LLM API Key'}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-700 focus:outline-none"
              >
                {showLlmKey ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Dynamic Model Selection */}
          <div>
            <label
              htmlFor="llm-model-select"
              className="block text-sm font-medium text-slate-800"
            >
              Model Name
            </label>
            <select
              id="llm-model-select"
              value={selectedModelOption}
              onChange={(e) => handleModelOptionChange(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              {activeModels.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </select>

            {llmProvider === 'gemini' && (
              <div
                className="mt-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50 via-blue-50 to-sky-50 p-3 sm:p-4 text-sm sm:text-base text-slate-800 shadow-sm ring-1 ring-indigo-500/15 transition-all duration-200 hover:border-indigo-300 hover:shadow-md"
                role="status"
              >
                <p className="leading-snug text-slate-700">
                  ✨ <span className="font-semibold text-indigo-950">Recommended: Gemini 3.1 Flash-Lite.</span>{' '}
                  For the fastest, most reliable legal petition generation, we highly recommend using this model.
                </p>
                {selectedModelOption !== 'gemini-3.1-flash-lite' ? (
                  <button
                    type="button"
                    onClick={() => handleModelOptionChange('gemini-3.1-flash-lite')}
                    className="shrink-0 self-start sm:self-center rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-1"
                  >
                    Use Recommended
                  </button>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 self-start sm:self-center rounded-full border border-indigo-200 bg-white/90 px-2.5 py-1 text-xs font-semibold text-indigo-700 shadow-2xs">
                    <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                    Active
                  </span>
                )}
              </div>
            )}

            {isCustomModelSelected && (
              <div className="mt-2">
                <label htmlFor="llm-custom-model-name" className="sr-only">
                  Custom Model Name
                </label>
                <input
                  ref={customModelInputRef}
                  id="llm-custom-model-name"
                  type="text"
                  value={customModelText}
                  onChange={(e) => {
                    setCustomModelText(e.target.value);
                    if (modelError) setModelError(null);
                  }}
                  placeholder={activeProviderMeta.modelPlaceholder}
                  autoComplete="off"
                  spellCheck={false}
                  autoFocus
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Allowed characters: letters, numbers, <code className="font-mono">. _ : / -</code>
                </p>
              </div>
            )}

            {modelError && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                {modelError}
              </p>
            )}

            <p className="mt-1 text-xs text-slate-500">
              Used to map facts to BNS, IPC, and Special Acts and draft your FIR petition.
            </p>
          </div>

          {/* Security Note */}
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
            <span>
              Your keys remain in your browser&apos;s <code className="font-mono">sessionStorage</code> (automatically cleared when you close this tab) and exist only in server RAM during the request.
            </span>
          </div>

          {savedFeedback && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>Configuration saved successfully.</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => {
                clearStoredApiSettings();
                const reset = loadStoredApiSettings();
                setSarvamApiKey('');
                setLlmApiKey('');
                setLlmProvider(reset.llmProvider);
                setSelectedModelOption(getModelsForProvider(reset.llmProvider)[0]);
                setCustomModelText('');
                setModelError(null);
                setSavedFeedback(false);
                onSaved?.({
                  sarvamApiKey: '',
                  llmProvider: reset.llmProvider,
                  llmApiKey: '',
                  llmModel: reset.llmModel,
                });
              }}
              className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 transition hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            >
              Clear Keys
            </button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                Save Configuration
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
