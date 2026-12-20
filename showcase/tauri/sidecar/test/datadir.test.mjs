// Non-destructive migration into ~/BuddyOS/Data: fresh install, legacy ~/.gg/sidekick move, Roamies/Data copy,
// failed copy fallback, leftover temp folders, and BUDDYOS_DATA_DIR/ROAMIES_DATA_DIR overrides.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyos-datadir-test-'));
process.env.BUDDYOS_DATA_DIR = path.join(TMP, 'import');
process.on('exit', () => fs.rmSync(TMP, { recursive: true, force: true }));
const { migrateData, dataPaths, isolationProblem, DATA_DIR, CONFIG_PATH, BUDDYOS_DIR } = await import('../datadir.mjs');

assert.equal(BUDDYOS_DIR, path.join(TMP, 'import', 'BuddyOS'), 'BUDDYOS_DATA_DIR stands in for the home folder');
assert.equal(DATA_DIR, path.join(TMP, 'import', 'BuddyOS', 'Data'));
assert.equal(CONFIG_PATH, path.join(DATA_DIR, 'settings.json'));

let n = 0;
const setup = (files = {}) => {
  const home = path.join(TMP, `h${n++}`), old = path.join(home, '.gg');
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(old, rel)), { recursive: true });
    fs.writeFileSync(path.join(old, rel), text);
  }
  fs.mkdirSync(home, { recursive: true });
  const logs = [];
  return { home, old, logs, run: (o = {}) => migrateData({ base: home, old, log: (m) => logs.push(m), ...o }) };
};
const memory = JSON.stringify({ version: 1, commitments: [{ id: 'c1', text: 'call mum' }], facts: [{ id: 'f1', text: 'likes tea' }] });
const settings = JSON.stringify({ onboarded: true, provider: 'anthropic' });
const full = {
  'sidekick.json': settings, 'sidekick.json.bak': settings,
  'sidekick/memory.json': memory, 'sidekick/memory.json.bak': memory, 'sidekick/usage.jsonl': '{"t":1}\n',
  'sidekick/sessions/20261118-101010-abcdef.json': '{"messages":[]}', 'sidekick/logs/2026-11-18.log': 'a line\n',
  'sidekick/beats/tour.json': '{}', 'sidekick/jobs.json': '[]', 'sidekick/.DS_Store': 'x', 'sidekick/memory.json.1.tmp': 'half',
  'sidekick/models/parakeet/vocab.txt': 'words',
};

// Fresh install: nothing old, nothing moved.
{
  const t = setup();
  const p = t.run();
  assert.deepEqual([p.dir, p.legacy, p.migrated], [path.join(t.home, 'BuddyOS', 'Data'), false, false]);
  assert.ok(!fs.existsSync(path.join(t.home, 'BuddyOS')), 'nothing is created until something is saved');
}

// Full legacy copy: verified, junk skipped, models copied (originals untouched), receipt written.
{
  const t = setup(full);
  const p = t.run();
  assert.equal(p.migrated, true); assert.equal(p.legacy, false);
  const D = p.dir;
  assert.equal(p.config, path.join(D, 'settings.json'));
  assert.equal(fs.readFileSync(path.join(D, 'settings.json'), 'utf8'), settings);
  assert.equal(fs.readFileSync(path.join(D, 'settings.json.bak'), 'utf8'), settings);
  assert.equal(fs.readFileSync(path.join(D, 'memory.json'), 'utf8'), memory);
  for (const rel of ['memory.json.bak', 'usage.jsonl', 'sessions/20261118-101010-abcdef.json', 'logs/2026-11-18.log', 'beats/tour.json', 'jobs.json']) {
    assert.equal(fs.readFileSync(path.join(D, rel), 'utf8'), full[`sidekick/${rel}`], rel);
  }
  assert.ok(!fs.existsSync(path.join(D, '.DS_Store')) && !fs.existsSync(path.join(D, 'memory.json.1.tmp')), 'junk stays behind');
  assert.equal(fs.readFileSync(path.join(D, 'models', 'parakeet', 'vocab.txt'), 'utf8'), 'words', 'the speech model comes across');
  assert.ok(fs.existsSync(path.join(t.old, 'sidekick', 'models')), 'original models preserved untouched');
  assert.ok(!fs.existsSync(path.join(t.old, 'sidekick', 'MOVED.txt')), 'never writes MOVED.txt into source');
  assert.equal(fs.readFileSync(path.join(t.old, 'sidekick', 'memory.json'), 'utf8'), memory);
  assert.ok(fs.existsSync(path.join(D, 'migration.json')), 'migration receipt written');
  assert.deepEqual(fs.readdirSync(path.join(t.home, 'BuddyOS')), ['Data'], 'no temporary folder left');

  const again = t.run();
  assert.deepEqual([again.dir, again.migrated, again.legacy], [D, false, false]);
}

// Corrupt copy fails check, cleans temp, falls back to source.
{
  const t = setup(full);
  const p = t.run({ afterCopy: (tmp) => fs.writeFileSync(path.join(tmp, 'memory.json'), '{"version":1') });
  assert.equal(p.legacy, true); assert.equal(p.migrated, false);
  assert.equal(p.dir, path.join(t.old, 'sidekick'));
  assert.deepEqual(fs.readdirSync(path.join(t.home, 'BuddyOS')), [], 'temp folder removed');
  assert.ok(t.run().migrated, 'next launch retries');
}

// Leftover temp folders from dead PIDs cleaned; live PID preserved.
{
  const t = setup(full);
  const dead = path.join(t.home, 'BuddyOS', '.Data-999999999.tmp'), live = path.join(t.home, 'BuddyOS', `.Data-${process.ppid}.tmp`);
  fs.mkdirSync(path.join(dead, 'sessions'), { recursive: true }); fs.writeFileSync(path.join(dead, 'memory.json'), 'half');
  fs.mkdirSync(live, { recursive: true });
  assert.ok(t.run().migrated);
  assert.ok(!fs.existsSync(dead));
  assert.ok(fs.existsSync(live));
}

// Agent process never migrates.
{
  const t = setup(full);
  const p = t.run({ agent: true });
  assert.equal(p.legacy, true);
  t.run();
  assert.equal(t.run({ agent: true }).legacy, false);
}

// dataPaths resolves once per folder.
{
  const base = path.join(TMP, 'env');
  fs.mkdirSync(path.join(base, 'sidekick'), { recursive: true });
  fs.writeFileSync(path.join(base, 'sidekick', 'memory.json'), memory);
  fs.writeFileSync(path.join(base, 'sidekick.json'), settings);
  const p = dataPaths({ BUDDYOS_DATA_DIR: base });
  assert.equal(p.dir, path.join(base, 'BuddyOS', 'Data')); assert.ok(p.migrated);
  assert.equal(dataPaths({ BUDDYOS_DATA_DIR: base }), p);
}
// Isolated test runs fail safe: no data-dir override, or one outside the test root / at the real home, is refused.
{
  const root = path.join(TMP, 'iso-root');
  assert.equal(isolationProblem({}), null, 'not a test run: no guard');
  assert.match(isolationProblem({ BUDDYOS_ISOLATED_TEST: '1' }), /refusing to run against the real user data/, 'no override named');
  assert.match(isolationProblem({ BUDDYOS_ISOLATED_TEST: '1', BUDDYOS_DATA_DIR: path.join(TMP, 'elsewhere'), BUDDYOS_TEST_ROOT: root }), /outside BUDDYOS_TEST_ROOT/, 'outside the disposable root');
  assert.match(isolationProblem({ BUDDYOS_ISOLATED_TEST: '1', BUDDYOS_DATA_DIR: os.homedir() }), /real home folder/, 'the real home itself');
  assert.equal(isolationProblem({ BUDDYOS_ISOLATED_TEST: '1', BUDDYOS_DATA_DIR: path.join(root, 'base'), BUDDYOS_TEST_ROOT: root }), null, 'inside the disposable root is fine');
  assert.equal(isolationProblem({ BUDDYOS_ISOLATED_TEST: '1', ROAMIES_DATA_DIR: path.join(root, 'base'), BUDDYOS_TEST_ROOT: root }), null, 'the legacy override counts too');
  assert.throws(() => dataPaths({ BUDDYOS_ISOLATED_TEST: '1' }), /refusing to run against the real user data/, 'dataPaths refuses before any migration or write');
}
console.log('datadir tests: passed');
