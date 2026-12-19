// Stage 1 migration tests: Roamies/Data -> BuddyOS/Data non-destructive copy, checksum & JSON verification,
// DPAPI credential verification (real Windows DPAPI + simulated partial failure), backup on re-migration, and fallback.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyos-migration-test-'));
process.env.BUDDYOS_DATA_DIR = path.join(TMP, 'env');
process.on('exit', () => fs.rmSync(TMP, { recursive: true, force: true }));
const { migrateData, verifyDpapiSecretsFile } = await import('../datadir.mjs');
const { createSecrets } = await import('../secrets.mjs');

function seedRoamies(base) {
  const rData = path.join(base, 'Roamies', 'Data');
  fs.mkdirSync(path.join(rData, 'sessions'), { recursive: true });
  fs.mkdirSync(path.join(rData, 'logs'), { recursive: true });
  fs.writeFileSync(path.join(rData, 'settings.json'), JSON.stringify({ provider: 'openai', model: 'gpt-5', look: 'jarvis' }));
  fs.writeFileSync(path.join(rData, 'memory.json'), JSON.stringify({ version: 1, commitments: [{ id: 'c1', text: 'Ship BuddyOS' }], facts: [{ id: 'f1', text: 'Uses Windows 11' }] }));
  fs.writeFileSync(path.join(rData, 'sessions', '20261218-223258-52b186.json'), JSON.stringify({ version: 1, id: '20261218-223258-52b186', messages: [{ role: 'user', content: 'hi' }] }));
  fs.writeFileSync(path.join(rData, 'logs', '2026-12-18.log'), '{"ev":"test"}\n');
  fs.writeFileSync(path.join(rData, 'settings.json.123.tmp'), 'stale-tmp');
  return rData;
}

// 1. Roamies/Data -> BuddyOS/Data preserves Roamies/Data 100% untouched & verifies real DPAPI on Windows.
{
  const base = path.join(TMP, 'case1');
  const rData = seedRoamies(base);
  if (process.platform === 'win32') {
    const store = createSecrets({ platform: 'win32', dataDir: rData });
    await store.set('fish-audio', 'test-dummy-secret-value-123');
  } else {
    fs.writeFileSync(path.join(rData, 'secrets.json'), JSON.stringify({ 'fish-audio': 'blob' }));
  }
  const beforeFiles = fs.readdirSync(rData).sort();

  const res = migrateData({ base, old: path.join(base, '.gg'), log: () => {} });
  assert.equal(res.migrated, true);
  assert.equal(res.legacy, false);
  assert.equal(res.source, 'roamies');
  assert.equal(res.dir, path.join(base, 'BuddyOS', 'Data'));
  assert.deepEqual(fs.readdirSync(rData).sort(), beforeFiles, 'Roamies/Data directory entries untouched');
  assert.ok(!fs.existsSync(path.join(rData, 'MOVED.txt')), 'no MOVED.txt in Roamies/Data');
  assert.ok(!fs.existsSync(path.join(res.dir, 'settings.json.123.tmp')), 'temp files skipped');
  assert.equal(res.receipt.checksumsOk, true);
  assert.equal(res.receipt.status, 'ok');
  if (process.platform === 'win32') {
    assert.equal(res.receipt.dpapi.checked, true);
    assert.equal(res.receipt.dpapi.total, 1);
    assert.equal(res.receipt.dpapi.verified, 1);
    assert.deepEqual(res.receipt.dpapi.failed, []);
    const migratedStore = createSecrets({ platform: 'win32', dataDir: res.dir });
    assert.equal(await migratedStore.get('fish-audio'), 'test-dummy-secret-value-123', 'DPAPI secret readable from BuddyOS/Data');
  }
}

// 2. Partial DPAPI failure preserves secrets.json intact and records limitation in receipt.
{
  const base = path.join(TMP, 'case2');
  const rData = seedRoamies(base);
  const secretsObj = { goodKey: 'ok-blob', badKey: 'corrupt-blob' };
  fs.writeFileSync(path.join(rData, 'secrets.json'), JSON.stringify(secretsObj));
  const res = migrateData({
    base,
    old: path.join(base, '.gg'),
    verifySecrets: (b) => b === 'ok-blob',
    log: () => {},
  });
  assert.equal(res.migrated, true);
  assert.equal(res.receipt.status, 'partial_dpapi');
  assert.deepEqual(res.receipt.dpapi.failed, ['badKey']);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(res.dir, 'secrets.json'), 'utf8')), secretsObj, 'secrets preserved intact');
}

// 3. Re-migration with force: true creates recoverable Data.bak-<ts> backup and restores on failure.
{
  const base = path.join(TMP, 'case3');
  const rData = seedRoamies(base);
  const first = migrateData({ base, old: path.join(base, '.gg'), verifySecrets: () => true, log: () => {} });
  assert.equal(first.migrated, true);
  fs.writeFileSync(path.join(first.dir, 'marker.txt'), 'keep-me');

  const failedForce = migrateData({
    base,
    old: path.join(base, '.gg'),
    force: true,
    afterCopy: (tmp) => fs.writeFileSync(path.join(tmp, 'settings.json'), '{bad'),
    log: () => {},
  });
  assert.equal(failedForce.legacy, true);
  assert.equal(fs.readFileSync(path.join(first.dir, 'marker.txt'), 'utf8'), 'keep-me', 'original BuddyOS/Data preserved on failed force');

  const okForce = migrateData({ base, old: path.join(base, '.gg'), force: true, verifySecrets: () => true, log: () => {} });
  assert.equal(okForce.migrated, true);
  assert.ok(okForce.backupDir && fs.existsSync(path.join(okForce.backupDir, 'marker.txt')), 'backup Data.bak-* holds prior BuddyOS/Data');
}

// 4. Direct verifyDpapiSecretsFile handles missing/unparseable files gracefully.
{
  assert.equal(verifyDpapiSecretsFile(path.join(TMP, 'nope.json')).checked, false);
  const bad = path.join(TMP, 'bad-secrets.json');
  fs.writeFileSync(bad, '{not-json');
  assert.deepEqual(verifyDpapiSecretsFile(bad).failed, ['<file>']);
}

console.log('migration tests: passed');
