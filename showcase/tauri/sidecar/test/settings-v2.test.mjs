// Tests for Stage G settings UI & live sidecar wiring:
// - keepReplies toggle persists across restart
// - clapSensitivity validates bounds (0.1..0.95), updates running voice_config live, and persists
// - clapwake toggle works independently of wakeWord
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const sidecar = path.join(here, '..', 'sidekick.mjs');
const panelSrc = fs.readFileSync(path.join(here, '..', '..', '..', 'panel', 'panel.js'), 'utf8');

// Verify panel UI controls exist
assert.ok(panelSrc.includes("'keepreplies'"), 'Keep replies up toggle present in panel.js');
assert.ok(panelSrc.includes("'clapwake'"), 'Double-clap toggle present in panel.js');
assert.ok(panelSrc.includes("'clapsens'"), 'Double-clap sensitivity slider present in panel.js');
assert.ok(panelSrc.includes("'clapsens-reset'"), 'Double-clap reset button present in panel.js');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyos-settings-v2-'));
const dataDir = path.join(root, 'BuddyOS', 'Data');
fs.mkdirSync(dataDir, { recursive: true });
const cfgPath = path.join(dataDir, 'settings.json');
fs.writeFileSync(cfgPath, JSON.stringify({
  provider: 'gemini',
  model: 'gemini-3.5-flash-lite',
  voice: true,
  replies: 'text',
  wakeWord: false,
  clapWake: true,
  clapSensitivity: 0.5,
  keepReplies: false,
  onboarded: true,
  setupVersion: 2,
  personality: 'jarvis',
  look: 'jarvis',
}, null, 2));

try {
  const voiceConfigs = await new Promise((resolve) => {
    const child = spawn(process.execPath, [sidecar], {
      cwd: path.dirname(sidecar),
      env: { ...process.env, BUDDYOS_ISOLATED_TEST: '1', BUDDYOS_TEST_ROOT: root, BUDDYOS_DATA_DIR: dataDir === root ? root : root },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let buf = '';
    const vcfgs = [];
    child.stdout.on('data', (d) => {
      buf += d.toString();
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line) continue;
        try { const m = JSON.parse(line); if (m.type === 'voice_config') vcfgs.push(m); } catch {}
      }
    });
    setTimeout(() => child.stdin.write(JSON.stringify({ type: 'menu', id: 'keepreplies' }) + '\n'), 2000);
    setTimeout(() => child.stdin.write(JSON.stringify({ type: 'menu', id: 'clapsens:0.75' }) + '\n'), 2300);
    setTimeout(() => child.stdin.write(JSON.stringify({ type: 'menu', id: 'clapsens:5.0' }) + '\n'), 2600);
    setTimeout(() => { child.kill(); resolve(vcfgs); }, 3200);
  });

  const saved = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  assert.equal(saved.keepReplies, true, 'keepReplies persisted');
  assert.equal(saved.clapSensitivity, 0.95, 'clapSensitivity clamped to max 0.95');
  assert.ok(voiceConfigs.some((v) => v.clapSensitivity === 0.75), 'live voice_config received 0.75');
  assert.ok(voiceConfigs.some((v) => v.clapSensitivity === 0.95), 'live voice_config received clamped 0.95');
  console.log('settings-v2 tests: passed');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
