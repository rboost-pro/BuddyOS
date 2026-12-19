// Stage 4A Personality tests: strictly 3 personalities (FRIDAY, JARVIS default, ULTRON),
// legacy migration, strict token-overhead budget, zero inactive-profile leakage, and Lite mode parity.
import assert from 'node:assert/strict';
import {
  DEFAULT_PERSONALITY,
  EVALUATION_PROMPTS,
  PERSONALITIES,
  PERSONALITY_IDS,
  PERSONALITY_LIST,
  estimateTokens,
  getPersonality,
  normalizePersonality,
  personalityBlock,
} from '../personalities.mjs';
import { liteSystem } from '../lite.mjs';

// 1. Exactly three personalities, JARVIS default
assert.deepEqual(PERSONALITY_IDS, ['friday', 'jarvis', 'ultron']);
assert.equal(Object.keys(PERSONALITIES).length, 3);
assert.equal(PERSONALITY_LIST.length, 3);
assert.equal(DEFAULT_PERSONALITY, 'jarvis');

// 2. Legacy look normalization
assert.equal(normalizePersonality('jarvis'), 'jarvis');
assert.equal(normalizePersonality('FRIDAY'), 'friday');
assert.equal(normalizePersonality('ultren'), 'ultron');
assert.equal(normalizePersonality('ultron'), 'ultron');
for (const legacy of ['classic', 'glayos', 'anime', 'sarah', 'adrian', 'rita', '', null, undefined, 'custom']) {
  assert.equal(normalizePersonality(legacy), 'jarvis', `legacy "${legacy}" defaults to jarvis`);
}

// 3. Token efficiency & zero inactive-profile leakage
for (const id of PERSONALITY_IDS) {
  const block = personalityBlock(id);
  const tokens = estimateTokens(block);
  assert.ok(tokens <= 260, `${id} personalityBlock (${tokens} tokens) exceeds 260-token ceiling`);
  assert.ok(block.includes(PERSONALITIES[id].name), `contains active name ${PERSONALITIES[id].name}`);
  assert.ok(block.includes('Never alter facts'), 'contains shared factuality/safety invariant');
  for (const other of PERSONALITY_IDS.filter((x) => x !== id)) {
    assert.ok(!block.includes(PERSONALITIES[other].name), `${id} block must not leak ${other}`);
  }
}

// 4. Lite mode parity
const lite = liteSystem({
  name: getPersonality('ultron').name,
  body: getPersonality('ultron').body,
  personalityBlock: personalityBlock('ultron'),
  user: 'Test',
  version: '0.1.0',
  panel: 'the panel',
  voice: false,
});
assert.ok(lite.includes('Active Personality: ULTRON'));
assert.ok(lite.includes('BuddyOS 0.1.0'));
assert.ok(!lite.includes('FRIDAY') && !lite.includes('JARVIS'));

// 5. Evaluation prompt suite completeness
assert.ok(EVALUATION_PROMPTS.length >= 5);
for (const p of EVALUATION_PROMPTS) {
  assert.ok(p.kind && p.prompt.length > 10);
}

console.log('personality tests: passed');
