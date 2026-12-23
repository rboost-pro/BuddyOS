// Regression test:
// 1. Active personality is the single source of truth for the wake phrase:
//    JARVIS -> "Jarvis", FRIDAY -> "Friday", ULTRON -> "Ultron" (even if stale wakeName is in settings.json).
// 2. Switching personalities JARVIS -> FRIDAY -> ULTRON -> JARVIS immediately emits updated voice_config
//    to the running voice helper without needing a restart or sending wake_hold: true.
// 3. Double-clap stays enabled across all personalities AND even when wakeWord is false.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const sidecar = path.join(here, '..', 'sidekick.mjs');
const EXPECTED = {
  jarvis: 'Jarvis',
  friday: 'Friday',
  ultron: 'Ultron',
};

async function runSidecar(root, commands = []) {
  return await new Promise((resolve) => {
    const child = spawn(process.execPath, [sidecar], {
      cwd: path.dirname(sidecar),
      env: {
        ...process.env,
        BUDDYOS_ISOLATED_TEST: '1',
        BUDDYOS_TEST_ROOT: root,
        BUDDYOS_DATA_DIR: root,
      },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let buf = '';
    const voiceConfigs = [];
    const wakeHolds = [];
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      child.kill();
      resolve({ voiceConfigs, wakeHolds });
    };
    let sentCommands = false;
    const sendCommands = () => {
      if (sentCommands || commands.length === 0) return;
      sentCommands = true;
      let delay = 100;
      for (const cmd of commands) {
        setTimeout(() => child.stdin.write(JSON.stringify(cmd) + '\n'), delay);
        delay += 350;
      }
      setTimeout(finish, delay + 800);
    };
    child.stdout.on('data', (d) => {
      buf += d.toString();
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line) continue;
        try {
          const m = JSON.parse(line);
          if (m.type === 'voice_config') {
            voiceConfigs.push(m);
            if (commands.length === 0) setTimeout(finish, 150);
            else sendCommands();
          }
          if (m.type === 'wake_hold') wakeHolds.push(m);
        } catch {}
      }
    });
    setTimeout(finish, 8000);
  });
}

function makeProfile(personality, overrides = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `buddyos-wake-p-${personality}-`));
  const dataDir = path.join(root, 'BuddyOS', 'Data');
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(
    path.join(dataDir, 'settings.json'),
    JSON.stringify({
      provider: 'gemini',
      model: 'gemini-3.5-flash-lite',
      voice: true,
      replies: 'text',
      wakeWord: true,
      // Deliberately stale wakeName to prove active personality overrides it.
      wakeName: 'Jarvis',
      clapWake: true,
      onboarded: true,
      setupVersion: 2,
      personality,
      look: personality,
      ...overrides,
    }, null, 2),
  );
  return root;
}

const roots = [];
try {
  // 1. Cold start under each personality emits its own wakeName + clap: true
  for (const [p, wantName] of Object.entries(EXPECTED)) {
    const root = makeProfile(p);
    roots.push(root);
    const { voiceConfigs, wakeHolds } = await runSidecar(root);
    assert.ok(voiceConfigs.length >= 1, `${p}: expected initial voice_config`);
    const last = voiceConfigs[voiceConfigs.length - 1];
    assert.equal(last.wake, true, `${p}: wake must be true`);
    assert.equal(last.wakeName, wantName, `${p}: wakeName must be ${wantName}`);
    assert.equal(last.clap, true, `${p}: double-clap must be enabled`);
    assert.equal(wakeHolds.filter((h) => h.on).length, 0, `${p}: must not hold wake on cold start`);
  }

  // 2. Switching JARVIS -> FRIDAY -> ULTRON -> JARVIS emits live wakeName updates
  const switchRoot = makeProfile('jarvis');
  roots.push(switchRoot);
  const { voiceConfigs, wakeHolds } = await runSidecar(switchRoot, [
    { type: 'menu', id: 'look:friday' },
    { type: 'menu', id: 'look:ultron' },
    { type: 'menu', id: 'look:jarvis' },
  ]);
  const names = voiceConfigs.map((m) => m.wakeName);
  assert.deepEqual(names, ['Jarvis', 'Friday', 'Ultron', 'Jarvis'], `expected live wakeName sequence, got ${JSON.stringify(names)}`);
  assert.ok(voiceConfigs.every((m) => m.clap === true), 'clap must stay enabled on every personality switch');
  assert.equal(wakeHolds.filter((h) => h.on).length, 0, 'personality switch must never send wake_hold: true');

  const saved = JSON.parse(fs.readFileSync(path.join(switchRoot, 'BuddyOS', 'Data', 'settings.json'), 'utf8'));
  assert.equal(saved.personality, 'jarvis');
  assert.equal(saved.wakeName, 'Jarvis');

  // 3. Double-clap remains enabled even when spoken wake word is disabled
  const clapOnlyRoot = makeProfile('ultron', { wakeWord: false, clapWake: true });
  roots.push(clapOnlyRoot);
  const clapOnly = await runSidecar(clapOnlyRoot);
  assert.ok(clapOnly.voiceConfigs.length >= 1, 'clap-only: expected voice_config');
  const lastClap = clapOnly.voiceConfigs[clapOnly.voiceConfigs.length - 1];
  assert.equal(lastClap.wake, false, 'clap-only: wake word must remain false');
  assert.equal(lastClap.wakeName, 'Ultron', 'clap-only: wakeName still tracks personality');
  assert.equal(lastClap.clap, true, 'clap-only: double-clap must remain enabled');

  console.log('wake-personality tests: passed');
} finally {
  for (const r of roots) {
    fs.rmSync(r, { recursive: true, force: true });
  }
}
