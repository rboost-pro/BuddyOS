// Stage 7 BuddyOS Doctor & Safe Repair tests:
// - Diagnostic categories & status schema
// - Tier 1 auto-repair (--fix) for missing dirs and orphaned .tmp files
// - Tier 2 approval-gated repair (blocked without --yes, repairs with --yes + backup + --rollback)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyos-doctor-test-'));
process.env.BUDDYOS_DATA_DIR = TMP;
process.on('exit', () => fs.rmSync(TMP, { recursive: true, force: true }));

const { runDoctor } = await import('../doctor.mjs');

const dataDir = path.join(TMP, 'BuddyOS', 'Data');
const configPath = path.join(dataDir, 'settings.json');
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(configPath, '{corrupt');
fs.writeFileSync(`${configPath}.bak`, JSON.stringify({ personality: 'jarvis' }));
fs.writeFileSync(path.join(dataDir, 'orphan.123.tmp'), 'stale');

// 1. Diagnose without modifying
const diag = await runDoctor({ dataDir, configPath, buddyDir: path.join(TMP, 'BuddyOS'), probeOllama: false });
assert.equal(diag.hasFailures, true);
assert.ok(diag.results.length >= 10);
assert.ok(fs.existsSync(path.join(dataDir, 'orphan.123.tmp')), 'diagnose-only never modifies files');

// 2. --fix without --yes: Tier 1 runs (dirs + tmp), Tier 2 blocked
const fix1 = await runDoctor({ fix: true, yes: false, dataDir, configPath, buddyDir: path.join(TMP, 'BuddyOS'), probeOllama: false });
assert.ok(!fs.existsSync(path.join(dataDir, 'orphan.123.tmp')), 'Tier 1 cleaned stale tmp');
assert.ok(fs.existsSync(path.join(dataDir, 'logs')), 'Tier 1 created logs/');
assert.equal(fix1.hasBlocked, true, 'Tier 2 blocked without --yes');
assert.equal(fs.readFileSync(configPath, 'utf8'), '{corrupt', 'corrupt settings untouched without --yes');

// 3. --fix --yes: Tier 2 repairs from .bak, logs repair, and supports --rollback
const fix2 = await runDoctor({ fix: true, yes: true, dataDir, configPath, buddyDir: path.join(TMP, 'BuddyOS'), probeOllama: false });
const rep = fix2.repairs.find((r) => r.repairId === 'repair_settings_bak');
assert.equal(rep?.status, 'FIXED');
assert.equal(JSON.parse(fs.readFileSync(configPath, 'utf8')).personality, 'jarvis');

const rb = await runDoctor({ rollback: rep.id, dataDir, configPath });
assert.equal(rb.rolledBack, true);
assert.equal(fs.readFileSync(configPath, 'utf8'), '{corrupt');

console.log('doctor tests: passed');
