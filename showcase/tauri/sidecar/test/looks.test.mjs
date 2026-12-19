// Stage 6 Visual & Personality alignment tests:
// Exactly 3 personalities (FRIDAY, JARVIS, ULTRON) across personalities.mjs, onboarding.js, panel.js, host.js, and 10-dither.js.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PERSONALITIES, PERSONALITY_IDS, PERSONALITY_LIST } from '../personalities.mjs';

const src = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const guide = src('../../../onboarding/onboarding.js');
const panel = src('../../../panel/panel.js');
const host = src('../../../roamies/host.js');
const dither = src('../../../roamies/10-dither.js');
const desktop = src('../../../desktop.html');

assert.deepEqual(PERSONALITY_IDS, ['friday', 'jarvis', 'ultron']);
assert.equal(new Set(PERSONALITY_LIST.map(([, , v]) => v)).size, 3, 'every personality has its own voice');

for (const id of PERSONALITY_IDS) {
  const p = PERSONALITIES[id];
  assert.ok(guide.includes(`['${id}', '${p.name}']`), `onboarding offers ${p.name}`);
  assert.ok(panel.includes(`${id}: '${p.greeting}'`), `panel QUIPS matches ${p.name} greeting`);
  assert.ok(guide.includes(`${id}: '${p.greeting}'`), `onboarding LOOK_QUIPS matches ${p.name} greeting`);
  assert.ok(host.includes(`${id}: '${p.name}'`), `host NAMES includes ${p.name}`);
}

assert.ok(desktop.includes('roamies/jarvis.js'));
assert.ok(desktop.includes('roamies/friday.js'));
assert.ok(desktop.includes('roamies/ultron.js'));
assert.ok(!desktop.includes('roamies/people.js'), 'legacy 8-look people.js removed from desktop.html');
assert.ok(dither.includes("pickLook = (l) => (l === 'friday' ? 'friday' : (l === 'ultron' || l === 'ultren') ? 'ultron' : 'jarvis')"));

console.log('looks tests: passed');
