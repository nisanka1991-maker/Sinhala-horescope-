/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { AI_PROVIDERS, type AIProviderId, type AIModelOption } from '../utils/aiProviders';

interface AISessionContextValue {
  provider: AIProviderId;
  setProvider: (p: AIProviderId) => void;
  model: string;
  setModel: (m: string) => void;
  availableModels: AIModelOption[];
  setAvailableModels: (models: AIModelOption[]) => void;
  // Security: strictly React RAM only — never written to localStorage, sessionStorage, cookies, or logs
  apiKey: string;
  setApiKey: (k: string) => void;
  customEndpoint: string;
  setCustomEndpoint: (u: string) => void;
  autoFallback: boolean;
  setAutoFallback: (v: boolean) => void;
  isLoadingModels: boolean;
  modelStatus: { kind: 'ok' | 'error'; msg: string } | null;
  fetchModelsForKey: (targetProvider: AIProviderId, keyVal: string, endpointVal: string) => Promise<void>;
  clearKey: () => void;
  lastFetchedKeySig: React.MutableRefObject<string>;
}

const AISessionContext = createContext<AISessionContextValue | null>(null);

export const AISessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [provider, setProviderState] = useState<AIProviderId>('gemini');
  const [model, setModel] = useState<string>(AI_PROVIDERS[0].defaultModel);
  const [availableModels, setAvailableModels] = useState<AIModelOption[]>([]);
  const [apiKey, setApiKey] = useState<string>('');
  const [customEndpoint, setCustomEndpoint] = useState<string>('');
  const [autoFallback, setAutoFallback] = useState<boolean>(true);
  const [isLoadingModels, setIsLoadingModels] = useState<boolean>(false);
  const [modelStatus, setModelStatus] = useState<{ kind: 'ok' | 'error'; msg: string } | null>(null);
  const lastFetchedKeySig = useRef<string>('');

  const setProvider = useCallback((nextId: AIProviderId) => {
    setProviderState(nextId);
    const nextSpec = AI_PROVIDERS.find((p) => p.id === nextId);
    if (nextSpec) setModel(nextSpec.defaultModel);
    setAvailableModels([]);
    setModelStatus(null);
    lastFetchedKeySig.current = '';
  }, []);

  const clearKey = useCallback(() => {
    setApiKey('');
    setAvailableModels([]);
    setModelStatus(null);
    lastFetchedKeySig.current = '';
  }, []);

  const fetchModelsForKey = useCallback(
    async (targetProvider: AIProviderId, keyVal: string, endpointVal: string) => {
      const trimmedKey = keyVal.trim();
      if (!trimmedKey || trimmedKey.length < 10) return;
      if (targetProvider === 'custom' && !endpointVal.trim()) return;

      const sig = `${targetProvider}|${endpointVal.trim()}|${trimmedKey.slice(-6)}|${trimmedKey.length}`;
      lastFetchedKeySig.current = sig;

      setIsLoadingModels(true);
      setModelStatus(null);
      try {
        const res = await fetch('/api/ai-models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: targetProvider,
            apiKey: trimmedKey,
            customEndpoint: targetProvider === 'custom' ? endpointVal.trim() : undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success || !Array.isArray(data.models) || data.models.length === 0) {
          setAvailableModels([]);
          setModelStatus({
            kind: 'error',
            msg: data.error || 'මොඩල් ලැයිස්තුව ලබා ගැනීමට නොහැකි විය. API යතුර පරීක්ෂා කරන්න.',
          });
          return;
        }
        const list: AIModelOption[] = data.models;
        setAvailableModels(list);
        const preferred = list.find((m) => m.recommended) || list[0];
        if (preferred) setModel(preferred.id);
        setModelStatus({
          kind: 'ok',
          msg: `මොඩල් ${list.length} ක් ස්වයංක්‍රීයව හඳුනාගත්තා (${preferred?.id || ''} තෝරා ඇත).`,
        });
      } catch {
        setAvailableModels([]);
        setModelStatus({
          kind: 'error',
          msg: 'සේවාදායකය හා සම්බන්ධ වී මොඩල් ලැයිස්තුව ලබා ගැනීමට නොහැකි විය.',
        });
      } finally {
        setIsLoadingModels(false);
      }
    },
    []
  );

  return (
    <AISessionContext.Provider
      value={{
        provider,
        setProvider,
        model,
        setModel,
        availableModels,
        setAvailableModels,
        apiKey,
        setApiKey,
        customEndpoint,
        setCustomEndpoint,
        autoFallback,
        setAutoFallback,
        isLoadingModels,
        modelStatus,
        fetchModelsForKey,
        clearKey,
        lastFetchedKeySig,
      }}
    >
      {children}
    </AISessionContext.Provider>
  );
};

export function useAISession(): AISessionContextValue {
  const ctx = useContext(AISessionContext);
  if (!ctx) {
    throw new Error('useAISession must be used inside AISessionProvider');
  }
  return ctx;
}
