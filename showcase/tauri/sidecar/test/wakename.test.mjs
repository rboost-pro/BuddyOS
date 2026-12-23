// The wake word's name, derived from the active personality (JARVIS -> Jarvis, FRIDAY -> Friday, ULTRON -> Ultron).
import assert from 'node:assert/strict';
import { cleanWakeName, wakeName } from '../wakename.mjs';

assert.deepEqual(cleanWakeName('Jarvis'), { ok: true, name: 'Jarvis' });
assert.deepEqual(cleanWakeName('  jarvis '), { ok: true, name: 'Jarvis' });
assert.deepEqual(cleanWakeName('Hey Jarvis'), { ok: true, name: 'Jarvis' }, 'the greeting is dropped');
assert.deepEqual(cleanWakeName('hi, NOVA'), { ok: true, name: 'Nova' });
assert.equal(cleanWakeName('Zoë').ok, false, 'under 4 letters');
assert.deepEqual(cleanWakeName('Chloë'), { ok: true, name: 'Chloë' }, 'letters beyond English');
assert.deepEqual(cleanWakeName(''), { ok: true, name: '' }, 'empty: back to default');
assert.deepEqual(cleanWakeName('Roamies'), { ok: true, name: '' });
assert.deepEqual(cleanWakeName('roamie'), { ok: true, name: '' });
for (const bad of ['Bob', 'Mr Jarvis', 'R2D2', 'Jar-vis', 'okay', 'Alexa', 'x'.repeat(21)]) {
  const r = cleanWakeName(bad);
  assert.equal(r.ok, false, `${bad} is refused`);
  assert.ok(r.why.length > 5, 'with a reason');
}
assert.equal(wakeName({}), 'Jarvis');
assert.equal(wakeName({ wakeName: 'Jarvis' }), 'Jarvis');
assert.equal(wakeName({ personality: 'jarvis' }), 'Jarvis');
assert.equal(wakeName({ personality: 'friday' }), 'Friday');
assert.equal(wakeName({ personality: 'ultron' }), 'Ultron');
// Active personality is the source of truth even if a stale wakeName is saved.
assert.equal(wakeName({ personality: 'friday', wakeName: 'Jarvis' }), 'Friday');
assert.equal(wakeName({ personality: 'ultron', wakeName: 'Jarvis' }), 'Ultron');
assert.equal(wakeName({ look: 'ultron' }), 'Ultron');
assert.equal(wakeName({ look: 'classic' }), 'Jarvis');
console.log('wake name tests: passed');