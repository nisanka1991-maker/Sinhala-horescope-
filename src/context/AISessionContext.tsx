/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { AIModelOption } from '../utils/aiProviders';

const DEFAULT_MODEL = 'gemini-helium';

const INITIAL_MODELS: AIModelOption[] = [
  {
    id: 'gemini-helium',
    label: 'Gemini Helium (Fast & Balanced — Default)',
    recommended: true,
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite (Ultra Fast)',
    recommended: true,
  },
];

interface AISessionContextValue {
  model: string;
  setModel: (m: string) => void;
  availableModels: AIModelOption[];
  autoFallback: boolean;
  setAutoFallback: (v: boolean) => void;
  aiConfigured: boolean | null;
  isLoadingModels: boolean;
  modelStatus: { kind: 'ok' | 'error'; msg: string } | null;
  refreshModels: () => Promise<void>;
}

const AISessionContext = createContext<AISessionContextValue | null>(null);

export const AISessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [model, setModel] = useState<string>(DEFAULT_MODEL);
  const [availableModels, setAvailableModels] = useState<AIModelOption[]>(INITIAL_MODELS);
  const [autoFallback, setAutoFallback] = useState<boolean>(true);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [isLoadingModels, setIsLoadingModels] = useState<boolean>(false);
  const [modelStatus, setModelStatus] = useState<{ kind: 'ok' | 'error'; msg: string } | null>(null);

  const refreshModels = useCallback(async () => {
    setIsLoadingModels(true);
    setModelStatus(null);
    try {
      const res = await fetch('/api/ai-models', { method: 'GET' });
      const data = await res.json();
      if (!res.ok || !data.success || !Array.isArray(data.models) || data.models.length === 0) {
        setAiConfigured(false);
        setModelStatus({
          kind: 'error',
          msg: data.error || 'AI සේවාව සමඟ සම්බන්ධ වීමට නොහැකි විය.',
        });
        return;
      }

      const list: AIModelOption[] = data.models;
      setAvailableModels(list);
      const isConfigured = Boolean(data.configured);
      setAiConfigured(isConfigured);

      setModel((prev) => {
        if (list.some((m) => m.id === prev)) return prev;
        return String(data.defaultModel || list[0].id);
      });

      if (isConfigured) {
        setModelStatus({
          kind: 'ok',
          msg: `Google Gemini AI සේවාදායකය සූදානම් (මොඩල් ${list.length} ක් ලබාගත හැක).`,
        });
      } else {
        setModelStatus({
          kind: 'error',
          msg: 'සේවාදායකයේ GEMINI_API_KEY සකස් කර නොමැත. Settings > Secrets හි එය සකස් කරන්න.',
        });
      }
    } catch {
      setAiConfigured(null);
      setModelStatus({
        kind: 'error',
        msg: 'සේවාදායකය හා සම්බන්ධ වී AI තත්ත්වය පරීක්ෂා කිරීමට නොහැකි විය.',
      });
    } finally {
      setIsLoadingModels(false);
    }
  }, []);

  useEffect(() => {
    refreshModels();
  }, [refreshModels]);

  return (
    <AISessionContext.Provider
      value={{
        model,
        setModel,
        availableModels,
        autoFallback,
        setAutoFallback,
        aiConfigured,
        isLoadingModels,
        modelStatus,
        refreshModels,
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
