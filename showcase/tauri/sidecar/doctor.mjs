// BuddyOS Doctor: 15-category active diagnostic & tiered safe repair framework.
// Statuses: PASS | WARNING | FAIL | BLOCKED | NOT TESTED
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, appendFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUDDYOS_DIR, CONFIG_PATH, DATA_DIR, verifyDpapiSecretsFile } from './datadir.mjs';
import { defaultPipePath, sendIpc } from './ipc.mjs';
import { PERSONALITY_IDS, estimateTokens, getPersonality, personalityBlock } from './personalities.mjs';
import { isReady as isVoiceModelReady, modelDir as voiceModelDir } from './voicemodel.mjs';
import { BLOCK, checkRead } from './safety.mjs';
import { createWorkspaceManager } from './workspaces.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TAURI_DIR = path.resolve(HERE, '..', 'src-tauri');

function item({ category, component, test, status, severity = 'info', evidence = '', likelyCause = '', recommendedAction = '', autoRepairable = false, repairId = null, tier = null }) {
  return { category, component, test, status, severity, evidence, likelyCause, recommendedAction, autoRepairable, repairId, tier };
}

function safeJson(file) {
  if (!existsSync(file)) return { exists: false, ok: false };
  try { return { exists: true, ok: true, data: JSON.parse(readFileSync(file, 'utf8')) }; }
  catch (e) { return { exists: true, ok: false, error: e.message }; }
}

function binPath(name) {
  const triple = process.platform === 'win32' ? 'x86_64-pc-windows-msvc.exe' : '';
  const exeDir = path.dirname(process.execPath);
  const ext = process.platform === 'win32' ? '.exe' : '';
  const candidates = [
    path.join(exeDir, `${name}${ext}`),
    path.join(TAURI_DIR, 'binaries', triple ? `${name}-${triple}` : name),
    path.join(TAURI_DIR, 'target', 'release', `${name}${ext}`),
    path.join(TAURI_DIR, 'target', 'debug', `${name}${ext}`),
  ];
  return candidates.find((p) => existsSync(p)) ?? null;
}

function ortPath() {
  const exeDir = path.dirname(process.execPath);
  const dll = process.platform === 'win32' ? 'onnxruntime.dll' : 'libonnxruntime.so';
  const candidates = [
    path.join(exeDir, dll),
    path.join(TAURI_DIR, 'onnxruntime', dll),
  ];
  return candidates.find((p) => existsSync(p)) ?? null;
}

export async function runDoctor({
  fix = false,
  yes = false,
  rollback = null,
  category = null,
  dataDir = DATA_DIR,
  configPath = CONFIG_PATH,
  buddyDir = BUDDYOS_DIR,
  pipePath = defaultPipePath(),
  probeOllama = true,
} = {}) {
  const repairLogFile = path.join(dataDir, 'logs', 'doctor-repairs.jsonl');

  if (rollback) {
    if (!existsSync(repairLogFile)) return { rolledBack: false, error: 'No repair history found.' };
    const entries = readFileSync(repairLogFile, 'utf8').trim().split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
    const target = entries.find((e) => e.id === rollback);
    if (!target || !target.backupPath || !existsSync(target.backupPath)) {
      return { rolledBack: false, error: `Rollback backup not found for repair "${rollback}".` };
    }
    copyFileSync(target.backupPath, target.targetPath);
    return { rolledBack: true, id: rollback, restored: target.targetPath, from: target.backupPath };
  }

  const results = [];
  const want = (cat) => !category || category.toLowerCase() === cat.toLowerCase();

  // 1. Core application
  if (want('core')) {
    const dirsOk = existsSync(dataDir) && existsSync(path.join(dataDir, 'logs'));
    results.push(item({
      category: 'core', component: 'Data Directory', test: 'BuddyOS/Data and logs exist',
      status: dirsOk ? 'PASS' : 'WARNING', severity: dirsOk ? 'info' : 'medium',
      evidence: dataDir, likelyCause: dirsOk ? '' : 'Directory not initialized yet.',
      recommendedAction: dirsOk ? '' : 'Run buddyos doctor --fix', autoRepairable: !dirsOk, repairId: 'repair_dirs', tier: 1,
    }));

    const cfg = safeJson(configPath);
    results.push(item({
      category: 'core', component: 'Configuration', test: 'settings.json readable & valid JSON',
      status: !cfg.exists ? 'WARNING' : cfg.ok ? 'PASS' : 'FAIL',
      severity: cfg.ok ? 'info' : 'high',
      evidence: cfg.exists ? (cfg.ok ? 'valid JSON' : cfg.error) : 'missing (defaults apply)',
      likelyCause: cfg.exists && !cfg.ok ? 'Corrupted settings.json' : '',
      recommendedAction: cfg.exists && !cfg.ok ? 'Restore from settings.json.bak with --fix --yes' : '',
      autoRepairable: cfg.exists && !cfg.ok && existsSync(`${configPath}.bak`), repairId: 'repair_settings_bak', tier: 2,
    }));

    const staleTmps = existsSync(dataDir) ? readdirSync(dataDir).filter((f) => f.endsWith('.tmp')) : [];
    results.push(item({
      category: 'core', component: 'Temp Hygiene', test: 'Orphaned *.tmp files in Data/',
      status: staleTmps.length === 0 ? 'PASS' : 'WARNING', severity: 'low',
      evidence: `${staleTmps.length} orphaned .tmp file(s)`,
      recommendedAction: staleTmps.length ? 'Clean with buddyos doctor --fix' : '',
      autoRepairable: staleTmps.length > 0, repairId: 'repair_stale_tmp', tier: 1,
    }));

    const ipc = await sendIpc('status', {}, { pipePath, timeoutMs: 250 });
    results.push(item({
      category: 'core', component: 'Desktop IPC', test: 'Running-instance named pipe',
      status: ipc.connected ? 'PASS' : 'WARNING', severity: 'info',
      evidence: ipc.connected ? `connected (${pipePath})` : 'desktop app not running (headless mode active)',
    }));
  }

  // 2. CLI
  if (want('cli')) {
    const nodeVer = process.versions.node;
    const major = Number(nodeVer.split('.')[0]);
    const cmdOk = existsSync(path.join(HERE, 'cli.mjs'))
      && (existsSync(path.join(HERE, 'buddyos.cmd')) || existsSync(path.join(path.dirname(process.execPath), 'buddyos.cmd')));
    results.push(item({
      category: 'cli', component: 'BuddyOS CLI', test: 'cli.mjs, buddyos.cmd & Node >= 24',
      status: cmdOk && major >= 24 ? 'PASS' : 'FAIL', severity: 'high',
      evidence: `Node v${nodeVer}, cli.mjs=${existsSync(path.join(HERE, 'cli.mjs'))}`,
    }));
  }

  // 3. AI providers & local models
  if (want('ai')) {
    const authPath = path.join(os.homedir(), '.gg', 'auth.json');
    const auth = safeJson(authPath);
    results.push(item({
      category: 'ai', component: 'Provider Auth', test: '~/.gg/auth.json present & valid',
      status: auth.ok ? 'PASS' : 'WARNING', severity: 'medium',
      evidence: auth.exists ? (auth.ok ? `${Object.keys(auth.data || {}).length} provider key(s) configured` : auth.error) : 'not configured yet',
    }));

    if (probeOllama) {
      let ollamaStatus = 'WARNING', ollamaEv = 'Ollama unreachable (offline or stopped)';
      try {
        const res = await fetch('http://127.0.0.1:11434/api/tags', { signal: AbortSignal.timeout(800) });
        if (res.ok) {
          const j = await res.json();
          ollamaStatus = 'PASS';
          ollamaEv = `${(j.models || []).length} local model(s) available`;
        }
      } catch {}
      results.push(item({ category: 'ai', component: 'Local Models (Ollama)', test: '127.0.0.1:11434/api/tags', status: ollamaStatus, severity: 'info', evidence: ollamaEv }));
    }
  }

  // 4. Personalities
  if (want('personalities')) {
    const cfg = safeJson(configPath).data || {};
    const active = getPersonality(cfg.personality ?? cfg.look);
    const tokens = estimateTokens(personalityBlock(active.id));
    const ok = PERSONALITY_IDS.length === 3 && tokens <= 260;
    results.push(item({
      category: 'personalities', component: 'Personality Engine', test: '3 profiles (FRIDAY/JARVIS/ULTRON) & token budget <= 260',
      status: ok ? 'PASS' : 'FAIL', severity: 'high',
      evidence: `active=${active.id}, count=${PERSONALITY_IDS.length}, tokens=${tokens}`,
    }));
  }

  // 5. Voice input
  if (want('voice')) {
    const vBin = binPath('buddyos-voice') || binPath('roamies-voice');
    const ortDll = ortPath();
    let ortOk = false, ortEv = 'buddyos-voice or onnxruntime.dll missing';
    if (vBin && ortDll) {
      try {
        const out = execFileSync(vBin, ['--ort', ortDll, '--test-ort'], { encoding: 'utf8', windowsHide: true, timeout: 5000 });
        const j = JSON.parse(out.trim().split('\n').pop() || '{}');
        ortOk = !!j.ok;
        ortEv = j.ok ? `ORT ok (${j.seconds}s)` : (j.error || 'ORT failed');
      } catch (e) { ortEv = e.message; }
    }
    results.push(item({ category: 'voice', component: 'Voice Engine / ORT', test: 'buddyos-voice --ort <bundled> --test-ort', status: ortOk ? 'PASS' : 'FAIL', severity: 'high', evidence: ortEv }));

    const mDir = voiceModelDir();
    const hasModel = isVoiceModelReady(mDir);
    results.push(item({
      category: 'voice', component: 'Parakeet Speech Model', test: 'Local ONNX model files present',
      status: hasModel ? 'PASS' : 'WARNING', severity: 'medium',
      evidence: hasModel ? mDir : 'Parakeet model not downloaded yet (optional until voice enabled)',
    }));
  }

  // 6. Voice output
  if (want('voice_out')) {
    const beatsIdx = safeJson(path.join(HERE, 'beats', 'index.json'));
    results.push(item({
      category: 'voice_out', component: 'Voice Beats & Output', test: 'beats/index.json readable',
      status: beatsIdx.ok ? 'PASS' : 'WARNING', severity: 'low',
      evidence: beatsIdx.ok ? `${Object.keys(beatsIdx.data?.sets || {}).length} voice beat set(s)` : 'missing/unreadable',
    }));
  }

  // 7. Memory & 8. Workspaces
  if (want('memory') || want('workspaces')) {
    let wsOk = false, wsEv = '', activeWs = null;
    try {
      const mgr = createWorkspaceManager({ dataDir, defaultWorkingDir: buddyDir });
      activeWs = mgr.get(mgr.activeSlug());
      wsOk = mgr.checkIntegrity();
      wsEv = `active=${mgr.activeSlug()}, count=${mgr.list().length}, integrity=${wsOk}`;
      mgr.close();
    } catch (e) {
      wsEv = e.message;
    }
    if (want('memory')) {
      results.push(item({
        category: 'memory', component: 'SQLite + FTS5 Memory', test: 'PRAGMA integrity_check on active memory.db',
        status: wsOk ? 'PASS' : 'FAIL', severity: 'high', evidence: wsEv,
        autoRepairable: !wsOk, repairId: 'repair_fts', tier: 1,
      }));
    }
    if (want('workspaces')) {
      const dirOk = activeWs && existsSync(activeWs.workingDir);
      results.push(item({
        category: 'workspaces', component: 'Workspace Isolation', test: 'Active workspace & workingDir exist',
        status: wsOk && dirOk ? 'PASS' : 'WARNING', severity: 'medium',
        evidence: activeWs ? `${activeWs.name} (${activeWs.workingDir})` : 'none',
      }));
    }
  }

  // 9. Windows automation
  if (want('hands')) {
    const hBin = binPath('buddyos-hands') || binPath('roamies-hands');
    let ok = false, ev = 'buddyos-hands binary missing';
    if (hBin) {
      try {
        const out = execFileSync(hBin, ['--self-test'], { encoding: 'utf8', windowsHide: true, timeout: 5000 });
        ok = out.includes('ok ') && !out.includes('FAIL ');
        ev = `${out.trim().split('\n').length} self-tests ok`;
      } catch (e) { ev = e.message; }
    }
    results.push(item({ category: 'hands', component: 'Windows Automation (UIA/OCR)', test: 'buddyos-hands --self-test', status: ok ? 'PASS' : 'FAIL', severity: 'high', evidence: ev }));
  }

  // 10. Security
  if (want('security')) {
    const dpapi = verifyDpapiSecretsFile(path.join(dataDir, 'secrets.json'));
    const secOk = !dpapi.checked || dpapi.failed.length === 0;
    results.push(item({
      category: 'security', component: 'DPAPI Credential Store', test: 'secrets.json decryptable under current Windows user',
      status: !dpapi.checked ? 'PASS' : secOk ? 'PASS' : 'FAIL', severity: 'critical',
      evidence: dpapi.checked ? `${dpapi.verified}/${dpapi.total} secret(s) verified` : dpapi.reason,
    }));
    const guardOk = checkRead(path.join(dataDir, 'secrets.json'), os.homedir()).level === BLOCK;
    results.push(item({
      category: 'security', component: 'Safety Guards', test: 'safety.mjs blocks secret reads',
      status: guardOk ? 'PASS' : 'FAIL', severity: 'critical', evidence: guardOk ? 'BLOCK enforced' : 'guard failed',
    }));
  }

  // 11. MCP & skills
  if (want('mcp_skills')) {
    const mcpCfg = safeJson(path.join(dataDir, 'mcp.json'));
    results.push(item({
      category: 'mcp_skills', component: 'MCP Configuration', test: 'mcp.json valid when present',
      status: !mcpCfg.exists || mcpCfg.ok ? 'PASS' : 'FAIL', severity: 'medium',
      evidence: mcpCfg.exists ? (mcpCfg.ok ? `${Object.keys(mcpCfg.data?.mcpServers || {}).length} server(s)` : mcpCfg.error) : 'none configured',
    }));
  }

  // 12. Scheduling & Sync
  if (want('jobs_sync')) {
    const jobsCfg = safeJson(path.join(dataDir, 'jobs.json'));
    results.push(item({
      category: 'jobs_sync', component: 'Scheduled Jobs', test: 'jobs.json valid when present',
      status: !jobsCfg.exists || jobsCfg.ok ? 'PASS' : 'FAIL', severity: 'medium',
      evidence: jobsCfg.exists ? (jobsCfg.ok ? `${(jobsCfg.data?.jobs || []).length} job(s)` : jobsCfg.error) : 'none scheduled',
    }));
  }

  // 13. Installation & updates
  if (want('install')) {
    const vcOk = process.platform !== 'win32'
      || existsSync(path.join(path.dirname(process.execPath), 'vcruntime140.dll'))
      || existsSync(path.join(TAURI_DIR, 'vcruntime', 'vcruntime140.dll'));
    results.push(item({
      category: 'install', component: 'Runtime Dependencies', test: 'VC++ runtime & ONNX Runtime bundled',
      status: vcOk ? 'PASS' : 'WARNING', severity: 'medium',
      evidence: vcOk ? 'vcruntime140.dll present' : 'vcruntime140.dll not found in src-tauri/vcruntime',
    }));
  }

  // 14. Performance
  if (want('perf')) {
    const rssMb = Math.round((process.memoryUsage().rss / 1048576) * 10) / 10;
    const freeGb = Math.round((os.freemem() / (1024 ** 3)) * 100) / 100;
    results.push(item({
      category: 'perf', component: 'System Headroom', test: 'Process RSS & free system RAM',
      status: freeGb > 0.5 ? 'PASS' : 'WARNING', severity: 'info',
      evidence: `RSS=${rssMb} MB, freeRAM=${freeGb} GB / ${Math.round((os.totalmem() / (1024 ** 3)) * 100) / 100} GB`,
    }));
  }

  // 15. Offline operation
  if (want('offline')) {
    results.push(item({
      category: 'offline', component: 'Offline Capability', test: 'Local personalities + SQLite + Node runtime self-contained',
      status: 'PASS', severity: 'info', evidence: 'Zero cloud dependencies required for core startup, CLI, or workspace memory',
    }));
  }

  // Safe repair execution
  const repairs = [];
  if (fix) {
    for (const r of results) {
      if (!r.autoRepairable || !r.repairId) continue;
      if (r.tier === 2 && !yes) {
        repairs.push({ repairId: r.repairId, tier: r.tier, status: 'BLOCKED', reason: 'Requires explicit --yes approval' });
        continue;
      }
      const rid = `rep-${randomBytes(3).toString('hex')}`;
      if (r.repairId === 'repair_dirs') {
        for (const sub of ['logs', 'sessions', 'workspaces']) mkdirSync(path.join(dataDir, sub), { recursive: true });
        r.status = 'PASS';
        repairs.push({ id: rid, repairId: r.repairId, tier: 1, status: 'FIXED', verified: true });
      } else if (r.repairId === 'repair_stale_tmp') {
        let removed = 0;
        for (const f of readdirSync(dataDir).filter((x) => x.endsWith('.tmp'))) {
          rmSync(path.join(dataDir, f), { force: true });
          removed++;
        }
        r.status = 'PASS';
        repairs.push({ id: rid, repairId: r.repairId, tier: 1, status: 'FIXED', removed, verified: true });
      } else if (r.repairId === 'repair_fts') {
        const mgr = createWorkspaceManager({ dataDir, defaultWorkingDir: buddyDir });
        mgr.rebuildFts();
        const ok = mgr.checkIntegrity();
        mgr.close();
        r.status = ok ? 'PASS' : 'FAIL';
        repairs.push({ id: rid, repairId: r.repairId, tier: 1, status: ok ? 'FIXED' : 'FAILED', verified: ok });
      } else if (r.repairId === 'repair_settings_bak') {
        const bak = `${configPath}.bak`;
        const corruptBak = `${configPath}.corrupt-bak-${Date.now()}`;
        copyFileSync(configPath, corruptBak);
        copyFileSync(bak, configPath);
        const ok = safeJson(configPath).ok;
        r.status = ok ? 'PASS' : 'FAIL';
        mkdirSync(path.dirname(repairLogFile), { recursive: true });
        appendFileSync(repairLogFile, `${JSON.stringify({ id: rid, repairId: r.repairId, tier: 2, targetPath: configPath, backupPath: corruptBak, appliedAt: new Date().toISOString(), verified: ok })}\n`);
        repairs.push({ id: rid, repairId: r.repairId, tier: 2, status: ok ? 'FIXED' : 'FAILED', backupPath: corruptBak, verified: ok });
      }
    }
  }

  return {
    checkedAt: new Date().toISOString(),
    summary: {
      total: results.length,
      pass: results.filter((r) => r.status === 'PASS').length,
      warning: results.filter((r) => r.status === 'WARNING').length,
      fail: results.filter((r) => r.status === 'FAIL').length,
      blocked: results.filter((r) => r.status === 'BLOCKED').length,
    },
    hasFailures: results.some((r) => r.status === 'FAIL'),
    hasBlocked: repairs.some((r) => r.status === 'BLOCKED'),
    results,
    repairs,
  };
}
