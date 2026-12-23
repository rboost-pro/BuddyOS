// Regression test: notch.js dispatches FRIDAY, ULTRON, and JARVIS to their own LED renderers
// instead of falling back to the legacy blob renderer.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..', '..', '..');
const notchSrc = fs.readFileSync(path.join(root, 'roamies', 'notch.js'), 'utf8');

// Verify all three personalities dispatch to their dedicated LED renderer before the blob fallback
const fridayIdx = notchSrc.indexOf("st.look === 'friday' && R.friday");
const ultronIdx = notchSrc.indexOf("R.ultron.body(");
const jarvisIdx = notchSrc.indexOf("R.jarvis?.body(");
const blobIdx = notchSrc.indexOf("else blob(put, jst);");

assert.ok(fridayIdx > 0, 'notch.js must dispatch friday to R.friday.body');
assert.ok(ultronIdx > fridayIdx, 'notch.js must dispatch ultron to R.ultron.body');
assert.ok(jarvisIdx > ultronIdx, 'notch.js must retain jarvis R.jarvis.body dispatch');
assert.ok(blobIdx > jarvisIdx, 'legacy blob fallback must come strictly after all 3 personalities');

// Verify legacy 'ultren' alias also maps to R.ultron
assert.ok(notchSrc.includes("st.look === 'ultren'") || notchSrc.includes("st.look === 'ultron' || st.look === 'ultren'"), 'ultren alias resolves to ultron renderer');

console.log('notch-personality tests: passed');
