// Tests for Stage D retired model ID auto-migration:
// - Migrates default, lastModels, heavy, crew, and fallbacks
// - Preserves valid models and never switches providers
// - Handles malformed/partial configs and throwing providers safely
// - Idempotent on repeated calls
import assert from 'node:assert/strict';
import { updateModelPicks } from '../models.mjs';

const catalog = {
  openai: [{ id: 'gpt-6.3-astra' }, { id: 'gpt-6.3-astra-fast' }],
  gemini: [{ id: 'gemini-4-neon' }, { id: 'gemini-3.6-flash' }, { id: 'gemini-3.5-flash-lite' }],
  openrouter: [{ id: 'qwen/qwen3.8-max-0902' }],
};
const list = (p) => catalog[p] ?? [];

const cfg = {
  provider: 'gemini',
  model: 'gemini-3-flash',
  lastModels: { openai: 'gpt-6.2-astra', gemini: 'gemini-3.5-flash-lite' },
  heavy: { code: 'openai:gpt-6.2-astra-fast', draw: 'gemini:gemini-3.5-flash-lite' },
  crew: { scout: 'openrouter:qwen/qwen3.8-max' },
  fallbacks: ['gemini:gemini-4-argon', ''],
};

const changes = updateModelPicks(cfg, list);
assert.equal(changes.length, 5, `expected 5 migrations, got ${changes.length}: ${changes.join('; ')}`);
assert.equal(cfg.model, 'gemini-3.6-flash');
assert.equal(cfg.lastModels.openai, 'gpt-6.3-astra');
assert.equal(cfg.lastModels.gemini, 'gemini-3.5-flash-lite', 'valid model preserved');
assert.equal(cfg.heavy.code, 'openai:gpt-6.3-astra-fast');
assert.equal(cfg.heavy.draw, 'gemini:gemini-3.5-flash-lite');
assert.equal(cfg.crew.scout, 'openrouter:qwen/qwen3.8-max-0902');
assert.equal(cfg.fallbacks[0], 'gemini:gemini-4-neon');
assert.equal(cfg.fallbacks[1], '');

// Idempotent
assert.deepEqual(updateModelPicks(cfg, list), [], 'second run makes no changes');

// Malformed / unavailable provider never throws or mutates
assert.deepEqual(updateModelPicks(null, list), []);
assert.deepEqual(updateModelPicks({ provider: 'unknown', model: 'foo' }, list), []);
const throwing = { provider: 'gemini', model: 'gemini-3-flash' };
assert.deepEqual(updateModelPicks(throwing, () => { throw new Error('offline'); }), []);
assert.equal(throwing.model, 'gemini-3-flash', 'preserved on provider lookup failure');

// Does not migrate if old model is still listed
const stillValid = { provider: 'gemini', model: 'gemini-3-flash' };
assert.deepEqual(updateModelPicks(stillValid, () => [{ id: 'gemini-3-flash' }, { id: 'gemini-3.6-flash' }]), []);
assert.equal(stillValid.model, 'gemini-3-flash');

console.log('models migration tests: passed');
