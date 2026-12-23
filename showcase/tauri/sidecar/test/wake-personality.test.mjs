// Regression test: wake-word and double-clap config MUST be identical across all 3 personalities
// (JARVIS, FRIDAY, ULTRON) on cold start and after switching personalities.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const sidecar = path.join(here, '..', 'sidekick.mjs');
const PERSONALITIES = ['jarvis', 'friday', 'ultron'];

async function runSidecar(root, commands = []) {
  return await new Promise((resolve) => {
    const child = spawn(process.execPath, [sidecar], {
      cwd: path.dirname(sidecar),
      env: { ...process.env, BUDDYOS_TEST_ROOT: root },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let buf = '';
    const voiceConfigs = [];
    const wakeHolds = [];
    let sentAll = commands.length === 0;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      child.kill();
      resolve({ voiceConfigs, wakeHolds });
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
            if (sentAll && commands.length === 0) setTimeout(finish, 150);
          }
          if (m.type === 'wake_hold') wakeHolds.push(m);
        } catch {}
      }
    });
    if (commands.length > 0) {
      let delay = 2000;
      commands.forEach((cmd, idx) => {
        setTimeout(() => {
          child.stdin.write(JSON.stringify(cmd) + '\n');
          if (idx === commands.length - 1) sentAll = true;
        }, delay);
        delay += 350;
      });
      setTimeout(finish, delay + 1000);
    } else {
      setTimeout(finish, 6000);
    }
  });
}

function makeProfile(personality) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `buddyos-wake-p-${personality}-`));
  const dataDir = path.join(root, 'Data');
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(
    path.join(dataDir, 'settings.json'),
    JSON.stringify({
      provider: 'gemini',
      model: 'gemini-3.5-flash-lite',
      voice: true,
      replies: 'text',
      wakeWord: true,
      wakeName: 'Jarvis',
      clapWake: true,
      onboarded: true,
      setupVersion: 2,
      personality,
      look: personality,
    }, null, 2),
  );
  return root;
}

const pick = (m) => ({
  enabled: m.enabled,
  wake: m.wake,
  wakeName: m.wakeName,
  clap: m.clap,
  clapSensitivity: m.clapSensitivity,
  clapMinMs: m.clapMinMs,
  clapMaxMs: m.clapMaxMs,
});

const roots = [];
try {
  // 1. Cold start under each personality must emit identical wake + clap config
  const baseline = {};
  for (const p of PERSONALITIES) {
    const root = makeProfile(p);
    roots.push(root);
    const { voiceConfigs, wakeHolds } = await runSidecar(root);
    assert.ok(voiceConfigs.length >= 1, `${p}: expected initial voice_config`);
    assert.equal(wakeHolds.filter((h) => h.on).length, 0, `${p}: must not hold wake on cold start`);
    const cfg = pick(voiceConfigs[voiceConfigs.length - 1]);
    assert.equal(cfg.wake, true, `${p}: wake must stay enabled`);
    assert.equal(cfg.wakeName, 'Jarvis', `${p}: wakeName must remain Jarvis`);
    assert.equal(cfg.clap, true, `${p}: double-clap must stay enabled`);
    baseline[p] = cfg;
  }
  assert.deepEqual(baseline.friday, baseline.jarvis, 'FRIDAY and JARVIS voice_config must match');
  assert.deepEqual(baseline.ultron, baseline.jarvis, 'ULTRON and JARVIS voice_config must match');

  // 2. Switching across all three personalities must not disable wake/clap or leave wake_hold stuck
  const switchRoot = makeProfile('jarvis');
  roots.push(switchRoot);
  const { voiceConfigs, wakeHolds } = await runSidecar(switchRoot, [
    { type: 'menu', id: 'look:ultron' },
    { type: 'menu', id: 'look:friday' },
    { type: 'menu', id: 'look:jarvis' },
  ]);
  for (const vc of voiceConfigs) {
    assert.deepEqual(pick(vc), baseline.jarvis, 'personality switch must never alter wake/clap config');
  }
  assert.equal(wakeHolds.filter((h) => h.on).length, 0, 'personality switch must never send wake_hold: true');

  console.log('wake-personality tests: passed');
} finally {
  for (const r of roots) {
    fs.rmSync(r, { recursive: true, force: true });
  }
}
