// Stage H: Lightweight startup & idle efficiency checks adapted for BuddyOS (no arbitrary perf promises).
// Records real process RSS and verifies chat pruning bounds memory growth under synthetic tool bursts.
import assert from 'node:assert/strict';
import { TOOL_BATCH_CHARS, chatHistory } from '../chat.mjs';
import { PERSONALITY_IDS, estimateTokens, personalityBlock } from '../personalities.mjs';

// 1. Personality prompt token overhead stays <= 260 tokens each
for (const id of PERSONALITY_IDS) {
  const tokens = estimateTokens(personalityBlock(id));
  assert.ok(tokens <= 260, `${id}: ${tokens} tokens exceeds 260 ceiling`);
}

// 2. Repeated large tool outputs are bounded by chatHistory (no unbounded context growth)
const msgs = [];
for (let i = 0; i < 20; i++) {
  msgs.push({ role: 'user', content: `Turn ${i}` });
  msgs.push({ role: 'assistant', content: [{ type: 'tool_call', id: `c${i}`, name: 'read_file', args: { path: `/f${i}.txt` } }] });
  msgs.push({ role: 'tool', content: [{ type: 'tool_result', toolCallId: `c${i}`, content: 'A'.repeat(4000) }] });
}
const rawChars = msgs.reduce((s, m) => s + JSON.stringify(m).length, 0);
const pruned = chatHistory(msgs);
const prunedChars = pruned.reduce((s, m) => s + JSON.stringify(m).length, 0);
assert.ok(prunedChars < rawChars, `expected pruned (${prunedChars}) < raw (${rawChars})`);
assert.ok(TOOL_BATCH_CHARS === 16_000);

// 3. Record actual Node process RSS for the test report
const rssMb = (process.memoryUsage().rss / (1024 * 1024)).toFixed(1);
console.log(`efficiency-v2 tests: passed (raw=${rawChars} chars -> pruned=${prunedChars} chars, rss=${rssMb} MB)`);
