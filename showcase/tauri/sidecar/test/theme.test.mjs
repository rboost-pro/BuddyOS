// The three personality themes (showcase/roamies/theme.js): distinct palettes, JARVIS unchanged,
// hooks notified, unknown names fall back to JARVIS. Run: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const window = {};
vm.runInNewContext(fs.readFileSync(new URL('../../../roamies/theme.js', import.meta.url), 'utf8'), { window });
const R = window.Roamie;
assert.ok(R?.THEMES, 'themes registered');
for (const name of ['jarvis', 'ultron', 'friday']) {
  const t = R.THEMES[name];
  assert.equal(t.pal.length, 5, `${name}: five LED levels`);
  for (const c of t.pal) assert.equal(c.length, 3, `${name}: rgb triple`);
}
assert.deepEqual([...R.THEMES.jarvis.pal[3]], [120, 255, 226], 'JARVIS palette is the original, unchanged');
assert.equal(R.THEMES.jarvis.accent, '#78ffe2');
const [ur, ug, ub] = R.THEMES.ultron.pal[3];
assert.ok(ur > 200 && ug > 90 && ug < 170 && ub < 80, 'ULTRON brightest LED is warm orange, not mint');
assert.equal(R.THEMES.ultron.accent, '#ff8f2a');
const [fr, fg, fb] = R.THEMES.friday.pal[3];
assert.ok(fb > fg && fg > fr, 'FRIDAY brightest LED is ice blue, distinct from JARVIS mint');
assert.notDeepEqual(JSON.stringify(R.THEMES.friday.pal), JSON.stringify(R.THEMES.jarvis.pal));
assert.notDeepEqual(JSON.stringify(R.THEMES.ultron.pal), JSON.stringify(R.THEMES.jarvis.pal));

let seen = null;
R.onTheme((t) => { seen = t; });
assert.equal(seen, R.THEMES.jarvis, 'a new hook immediately gets the current (default JARVIS) theme');
R.applyTheme('ultron');
assert.equal(R.themeName, 'ultron');
assert.equal(seen, R.THEMES.ultron, 'hooks fire on switch');
R.applyTheme('ultren');
assert.equal(R.themeName, 'ultron', 'the legacy misspelling still maps to ULTRON');
R.applyTheme('nonsense');
assert.equal(R.themeName, 'jarvis', 'unknown falls back to JARVIS');
R.applyTheme('friday');
assert.equal(R.themeName, 'friday');

// Every page that renders a personality must load all three drawn looks and drive the CSS theme:
// a missing script means an invisible character for that personality (seen live in onboarding).
const read = (rel) => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
for (const page of ['../../../desktop.html', '../../../panel/index.html', '../../../onboarding/index.html']) {
  const html = read(page);
  for (const mod of ['jarvis.js', 'friday.js', 'ultron.js', 'theme.js']) assert.ok(html.includes(mod), `${page} loads ${mod}`);
}
const onboarding = read('../../../onboarding/onboarding.js');
assert.ok(onboarding.includes('Roamie.applyTheme'), 'onboarding applies the CSS theme when the look changes');
console.log('theme tests: passed');
