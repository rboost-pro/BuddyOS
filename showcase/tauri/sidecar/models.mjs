// Retired model ID auto-migration adapted from official Roamies 0.1.64 (AGPL-3.0).
// Never switches providers, never selects unrelated models, and is idempotent.
import { getModelsForProvider } from '@kenkaiiii/gg-core';

export const RETIRED_MODEL_REPLACEMENTS = new Map([
  ['openai:gpt-6.2-astra', 'gpt-6.3-astra'],
  ['openai:gpt-6.2-astra-fast', 'gpt-6.3-astra-fast'],
  ['gemini:gemini-4-argon', 'gemini-4-neon'],
  ['gemini:gemini-3-flash', 'gemini-3.6-flash'],
  ['openrouter:qwen/qwen3.8-max', 'qwen/qwen3.8-max-0902'],
]);

/**
 * Replaces retired model identifiers only when the old model is absent and its verified successor
 * exists on the exact same provider. Returns an array of human-readable migration notes.
 */
export function updateModelPicks(config, listProviderModels = getModelsForProvider) {
  const changes = [];
  if (!config || typeof config !== 'object') return changes;

  const replace = (provider, id, label) => {
    if (!provider || !id) return id;
    const key = `${provider}:${id}`;
    const next = RETIRED_MODEL_REPLACEMENTS.get(key);
    if (!next) return id;
    let available = [];
    try {
      available = (listProviderModels(provider) ?? []).map((m) => m.id);
    } catch {
      return id;
    }
    if (!available.includes(id) && available.includes(next)) {
      changes.push(`${label}: ${key} -> ${provider}:${next}`);
      return next;
    }
    return id;
  };

  const replaceSpec = (spec, label) => {
    if (typeof spec !== 'string' || !RETIRED_MODEL_REPLACEMENTS.has(spec)) return spec;
    const idx = spec.indexOf(':');
    if (idx <= 0) return spec;
    const provider = spec.slice(0, idx);
    const id = spec.slice(idx + 1);
    return `${provider}:${replace(provider, id, label)}`;
  };

  if (config.provider && config.model) {
    config.model = replace(config.provider, config.model, 'default');
  }
  if (config.lastModels && typeof config.lastModels === 'object' && !Array.isArray(config.lastModels)) {
    for (const [provider, id] of Object.entries(config.lastModels)) {
      config.lastModels[provider] = replace(provider, id, `lastModels.${provider}`);
    }
  }
  for (const [slotName, slots] of [
    ['heavy', config.heavy],
    ['crew', config.crew],
    ['fallbacks', config.fallbacks],
  ]) {
    if (!slots || typeof slots !== 'object') continue;
    for (const [key, spec] of Object.entries(slots)) {
      slots[key] = replaceSpec(spec, `${slotName}.${key}`);
    }
  }
  return changes;
}
