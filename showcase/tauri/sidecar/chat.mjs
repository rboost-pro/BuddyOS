// Chat context efficiency helpers adapted from official Roamies 0.1.64 (AGPL-3.0).
// Provides:
// 1. Batched tool-history pruning (chatHistory) to bound accumulated tool output & stabilize prompt caches.
// 2. Lazy tool-schema catalog (createToolCatalog / LOAD_TOOLS): keeps core tools loaded upfront and loads
//    additional schemas on demand. Loading a schema NEVER grants execution permission — each tool keeps its
//    own permission and approval checks inside its original execute() handler.
import { z } from 'zod';

const isUserRequest = (m) => m?.role === 'user' && !(Array.isArray(m.content) && m.content.every((p) => p?.type === 'tool_result'));

export const CHAT_TOOLS = new Set([
  'read_file',
  'read_window',
  'take_screenshot',
  'act_in_app',
  'open',
  'web_search',
  'remember_commitment',
  'update_commitment',
]);

export const LOAD_TOOLS = 'load_tools';

// Batch expiry avoids invalidating cached conversation prefixes on every small tool call.
export const TOOL_BATCH_CHARS = 16_000;

export const resultText = (c) =>
  typeof c === 'string' ? c : Array.isArray(c) ? c.map((p) => (p?.type === 'text' ? p.text : `[${p?.type ?? 'part'}]`)).join('\n') : String(c ?? '');

const excerpt = (s, n) => (s.length <= n ? s : `${s.slice(0, Math.floor((n * 3) / 4))} … [excerpt] … ${s.slice(-Math.floor(n / 4))}`);

function toolPreview(p) {
  if (p?.type === 'tool_result') {
    const text = resultText(p.content);
    const preview = excerpt(text, p.isError ? 600 : 200);
    return preview === text ? p : { ...p, content: preview };
  }
  if (p?.type !== 'tool_call') return p;
  const args = JSON.stringify(p.args ?? {});
  if (args.length <= 320) return p;
  // Preserve narration from draw calls so spoken answers remain coherent after pruning.
  const beats = p.name === 'draw' && p.args?.beats;
  const say = Array.isArray(beats) ? beats.map((b) => b?.say).filter(Boolean) : [];
  return { ...p, args: say.length ? { say } : { excerpt: excerpt(args, 240) } };
}

/**
 * Projects completed tool traffic into compact previews once accumulated tool payload exceeds
 * TOOL_BATCH_CHARS. Never mutates the original transcript array or in-flight tool exchanges,
 * and never deletes user messages or breaks tool_call/tool_result pairing.
 */
export function chatHistory(messages, batchChars = TOOL_BATCH_CHARS) {
  if (!Array.isArray(messages) || messages.length === 0) return messages ?? [];
  let cut = 0;
  let size = 0;
  let turn = 0;
  let turnSize = 0;
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    if (isUserRequest(m)) {
      if (turnSize > batchChars) {
        cut = i;
        size = 0;
      } else if (size + turnSize > batchChars) {
        cut = turn;
        size = turnSize;
      } else {
        size += turnSize;
      }
      turn = i;
      turnSize = 0;
    } else if (Array.isArray(m?.content)) {
      for (const p of m.content) {
        if (p?.type === 'tool_call') turnSize += JSON.stringify(p.args ?? {}).length;
        if (p?.type === 'tool_result') turnSize += resultText(p.content).length;
      }
    }
  }
  if (!cut) return messages;
  return messages.map((m, i) => {
    if (i >= cut || !['assistant', 'tool'].includes(m?.role) || !Array.isArray(m?.content)) return m;
    return { ...m, content: m.content.map(toolPreview) };
  });
}

/** Removes transient load_tools lookup exchanges so saved transcripts stay clean. */
export function withoutLookups(messages) {
  const ids = new Set();
  return messages.flatMap((m) => {
    if (!Array.isArray(m?.content) || (m.role !== 'assistant' && m.role !== 'tool')) return [m];
    const content = m.content.filter((p) => {
      if (p?.type === 'tool_call' && p.name === LOAD_TOOLS) {
        ids.add(p.id);
        return false;
      }
      return p?.type !== 'tool_result' || !ids.delete(p.toolCallId);
    });
    if (content.length === m.content.length) return [m];
    return content.some((p) => p?.type !== 'thinking') ? [{ ...m, content }] : [];
  });
}

/**
 * Wraps a list of tools into a lazy-loading catalog keeping CHAT_TOOLS active initially.
 * Returns { tools, reset, loadedNames, extraNames }.
 * Safety invariant: load_tools only appends the real tool object; it never bypasses permission gates.
 */
export function createToolCatalog(allTools, coreSet = CHAT_TOOLS) {
  const tools = allTools.filter((t) => coreSet.has(t.name));
  const extra = new Map(allTools.filter((t) => !coreSet.has(t.name)).map((t) => [t.name, t]));
  const base = tools.length;

  if (extra.size > 0) {
    tools.push({
      name: LOAD_TOOLS,
      description:
        'Load additional tool schemas for this request by name. Loading alone performs no action and grants no extra permission; each tool keeps its own safety and approval checks.',
      parameters: z.object({ names: z.array(z.string().min(1)).min(1).max(8) }),
      execute: async ({ names }) => {
        const added = [];
        const already = [];
        const unknown = [];
        for (const name of names) {
          if (tools.some((t) => t.name === name)) {
            already.push(name);
            continue;
          }
          const tool = extra.get(name);
          if (!tool) {
            unknown.push(name);
            continue;
          }
          tools.push(tool);
          added.push(name);
        }
        const parts = [];
        if (added.length) parts.push(`Loaded: ${added.join(', ')}.`);
        if (already.length) parts.push(`Already loaded: ${already.join(', ')}.`);
        if (unknown.length) parts.push(`Unknown tools (ignored): ${unknown.join(', ')}.`);
        return parts.join(' ') || 'No tools loaded.';
      },
    });
  }

  const baseWithLoader = tools.length;
  return {
    tools,
    coreCount: base,
    extraNames: [...extra.keys()],
    loadedNames: () => tools.map((t) => t.name),
    reset: () => {
      tools.length = baseWithLoader;
    },
  };
}

/** Rough JSON size estimate for measuring schema overhead before/after lazy loading. */
export function estimateSchemaChars(tools) {
  return tools.reduce((sum, t) => sum + (t.name?.length ?? 0) + (t.description?.length ?? 0) + JSON.stringify(t.parameters?.shape ?? {}).length, 0);
}
