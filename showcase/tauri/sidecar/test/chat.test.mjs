// Tests for Stage C chat efficiency helpers:
// - Core tools loaded initially (lazy catalog)
// - On-demand loading, unknown tool rejection, duplicate prevention
// - Permission invariant: loading a tool schema never grants execution permission
// - Batched tool-history pruning preserves recent turns, user messages, and call/result pairing
// - withoutLookups strips transient load_tools exchanges cleanly
import assert from 'node:assert/strict';
import { z } from 'zod';
import {
  CHAT_TOOLS,
  LOAD_TOOLS,
  TOOL_BATCH_CHARS,
  chatHistory,
  createToolCatalog,
  estimateSchemaChars,
  withoutLookups,
} from '../chat.mjs';

const makeTool = (name, desc = 'Test tool', permCheck = async () => 'ok') => ({
  name,
  description: desc,
  parameters: z.object({ input: z.string().optional() }),
  execute: permCheck,
});

// 1. Lazy catalog keeps only core tools + load_tools initially
let allowed = false;
const all = [
  ...[...CHAT_TOOLS].map((n) => makeTool(n, `Core tool ${n}`)),
  makeTool('run_shell', 'Run shell command', async () => (allowed ? 'ran' : 'DENIED')),
  makeTool('draw', 'Draw card or diagram'),
  makeTool('send_agent', 'Spawn background agent'),
];
const fullChars = estimateSchemaChars(all);
const catalog = createToolCatalog(all);
const initialChars = estimateSchemaChars(catalog.tools);

assert.equal(catalog.coreCount, CHAT_TOOLS.size, 'all core tools loaded initially');
assert.ok(catalog.loadedNames().includes(LOAD_TOOLS), 'load_tools present when extras exist');
assert.ok(!catalog.loadedNames().includes('run_shell'), 'extra tool not loaded initially');
assert.ok(initialChars < fullChars, `lazy catalog shrinks initial schemas (${initialChars} < ${fullChars})`);

// 2. Load extra tool, reject unknown, prevent duplicates
const loader = catalog.tools.find((t) => t.name === LOAD_TOOLS);
const r1 = await loader.execute({ names: ['run_shell', 'nonexistent_tool'] });
assert.ok(r1.includes('Loaded: run_shell'));
assert.ok(r1.includes('Unknown tools (ignored): nonexistent_tool'));
assert.equal(catalog.loadedNames().filter((n) => n === 'run_shell').length, 1);

const r2 = await loader.execute({ names: ['run_shell'] });
assert.ok(r2.includes('Already loaded: run_shell'));
assert.equal(catalog.loadedNames().filter((n) => n === 'run_shell').length, 1, 'no duplicate registration');

// 3. Permission invariant: loading a tool NEVER grants execution permission
const loadedShell = catalog.tools.find((t) => t.name === 'run_shell');
assert.equal(await loadedShell.execute({ input: 'ls' }), 'DENIED', 'permission gate remains enforced after loading');
allowed = true;
assert.equal(await loadedShell.execute({ input: 'ls' }), 'ran');

// 4. Reset drops dynamically loaded tools back to core + load_tools
catalog.reset();
assert.ok(!catalog.loadedNames().includes('run_shell'));
assert.equal(catalog.loadedNames().length, CHAT_TOOLS.size + 1);

// 5. Batched tool-history pruning preserves user messages, recent turn, and shortens old tool payloads
const bigText = 'X'.repeat(TOOL_BATCH_CHARS + 5000);
const msgs = [
  { role: 'user', content: 'First request' },
  { role: 'assistant', content: [{ type: 'tool_call', id: 'c1', name: 'read_file', args: { path: '/a.txt' } }] },
  { role: 'tool', content: [{ type: 'tool_result', toolCallId: 'c1', content: bigText }] },
  { role: 'user', content: 'Latest request' },
  { role: 'assistant', content: [{ type: 'tool_call', id: 'c2', name: 'web_search', args: { q: 'buddyos' } }] },
  { role: 'tool', content: [{ type: 'tool_result', toolCallId: 'c2', content: 'Fresh result' }] },
];
const pruned = chatHistory(msgs);
assert.equal(pruned.length, msgs.length, 'message count and pairing preserved');
assert.equal(pruned[0].content, 'First request', 'user message preserved');
assert.ok(pruned[2].content[0].content.length < 300, 'old huge tool result pruned to excerpt');
assert.equal(pruned[2].content[0].toolCallId, 'c1', 'toolCallId pairing intact');
assert.equal(pruned[5].content[0].content, 'Fresh result', 'latest turn stays intact');
assert.equal(msgs[2].content[0].content.length, bigText.length, 'original transcript is never mutated');

// 6. withoutLookups strips load_tools call & result cleanly
const withLookup = [
  { role: 'user', content: 'Help' },
  { role: 'assistant', content: [{ type: 'tool_call', id: 'lt1', name: LOAD_TOOLS, args: { names: ['draw'] } }] },
  { role: 'tool', content: [{ type: 'tool_result', toolCallId: 'lt1', content: 'Loaded: draw.' }] },
  { role: 'assistant', content: 'Done!' },
];
const stripped = withoutLookups(withLookup);
assert.equal(stripped.length, 2);
assert.equal(stripped[0].content, 'Help');
assert.equal(stripped[1].content, 'Done!');

console.log(`chat efficiency tests: passed (initial schema chars: ${initialChars} vs full: ${fullChars}, saved ${Math.round(((fullChars - initialChars) / fullChars) * 100)}%)`);
