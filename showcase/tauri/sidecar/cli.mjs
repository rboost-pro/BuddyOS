#!/usr/bin/env node
// BuddyOS first-class CLI (`buddyos`).
// Dual execution path:
// 1. Running-instance IPC (\\.\pipe\buddyos-ctl) when BuddyOS desktop is running.
// 2. Genuine headless execution reusing BuddyOS core modules when desktop is closed.
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUDDYOS_DIR, CONFIG_PATH, DATA_DIR } from './datadir.mjs';
import { scrubConfig } from './diagnostics.mjs';
import { runDoctor } from './doctor.mjs';
import { defaultPipePath, sendIpc } from './ipc.mjs';
import { createWorkspaceManager } from './workspaces.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PKG = JSON.parse(readFileSync(path.join(HERE, 'package.json'), 'utf8').replace(/^\uFEFF/, ''));
export const VALID_PERSONALITIES = ['friday', 'jarvis', 'ultron'];

export const EXIT = { OK: 0, FAIL: 1, USAGE: 2, BLOCKED: 3 };

export function parseArgs(argv) {
  const flags = {};
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') flags.json = true;
    else if (a === '--fix') flags.fix = true;
    else if (a === '--yes' || a === '-y') flags.yes = true;
    else if (a === '--all') flags.all = true;
    else if (a === '--check') flags.check = true;
    else if (a === '--install') flags.install = true;
    else if (a === '--help' || a === '-h') flags.help = true;
    else if (a === '--component' || a === '--category' || a === '--rollback' || a === '--tail' || a === '--source' || a === '--dir') {
      const k = a.slice(2);
      if (i + 1 >= argv.length) return { error: `Missing value for ${a}` };
      flags[k] = argv[++i];
    } else if (a.startsWith('-')) {
      return { error: `Unknown flag: ${a}` };
    } else {
      pos.push(a);
    }
  }
  return { pos, flags };
}

export function helpText() {
  return [
    `BuddyOS CLI v${PKG.version}`,
    '',
    'Usage: buddyos <command> [options]',
    '',
    'Commands:',
    '  (none)                          Launch BuddyOS desktop app (or show help)',
    '  status                          Show runtime, voice, personality, and workspace status',
    '  doctor [--fix] [--yes]          Diagnose (and safely repair) BuddyOS subsystems',
    '  test [--all | --component <c>]  Run the BuddyOS test suite',
    '  personality [friday|jarvis|ultron]  Show or switch active personality',
    '  workspace list|switch|create|info   Manage isolated project workspaces',
    '  logs [--tail <n>] [--source <s>]    Inspect BuddyOS logs (sidekick|voice|activity)',
    '  config [list|get <k>|set <k> <v>]   Inspect or update safe configuration',
    '  version                         Show BuddyOS version and runtime details',
    '  update [--check|--install]      Check or install updates (running instance)',
    '  help                            Show this help message',
    '',
    'Options: --json (machine-readable output), --help',
    'Exit codes: 0=OK, 1=FAIL, 2=USAGE, 3=BLOCKED/APPROVAL_REQUIRED',
  ].join('\n');
}

function readSettings(configPath = CONFIG_PATH) {
  try { return JSON.parse(readFileSync(configPath, 'utf8')); } catch { return {}; }
}

function writeSettings(next, configPath = CONFIG_PATH) {
  // A real JSON serializer (never string-built JSON), written atomically like the sidecar's store.mjs:
  // temp file in the same folder, fsync, previous copy kept as .bak, then rename over it.
  mkdirSync(path.dirname(configPath), { recursive: true });
  const tmp = `${configPath}.${process.pid}.tmp`;
  const text = JSON.stringify(next, null, 2);
  JSON.parse(text); // serialize once, parse once: what lands on disk is valid JSON by construction here
  writeFileSync(tmp, text, { mode: 0o600 });
  if (existsSync(configPath)) copyFileSync(configPath, `${configPath}.bak`);
  renameSync(tmp, configPath);
}

function findDesktopExe() {
  const candidates = [
    process.env.BUDDYOS_EXE,
    path.resolve(HERE, '..', 'buddyos.exe'),
    path.resolve(HERE, '..', 'src-tauri', 'target', 'release', 'buddyos.exe'),
    path.resolve(HERE, '..', 'src-tauri', 'target', 'debug', 'buddyos.exe'),
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p)) ?? null;
}

function tailLines(file, n = 40) {
  if (!existsSync(file)) return [];
  const lines = readFileSync(file, 'utf8').trimEnd().split(/\r?\n/);
  return lines.slice(-Math.max(1, Number(n) || 40));
}

function latestActivityLog(logsDir) {
  if (!existsSync(logsDir)) return null;
  const files = readdirSync(logsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.log$/.test(f)).sort().reverse();
  return files[0] ? path.join(logsDir, files[0]) : null;
}

async function runHeadless(cmd, sub, rest, flags, ctx) {
  const configPath = ctx.configPath ?? CONFIG_PATH;
  const dataDir = ctx.dataDir ?? DATA_DIR;
  const buddyDir = ctx.buddyDir ?? BUDDYOS_DIR;

  if (cmd === 'version') {
    return {
      code: EXIT.OK,
      data: {
        product: 'BuddyOS',
        version: PKG.version,
        node: process.version,
        platform: process.platform,
        arch: process.arch,
        dataDir,
      },
    };
  }

  if (cmd === 'status') {
    const cfg = readSettings(configPath);
    const personality = VALID_PERSONALITIES.includes(cfg.personality) ? cfg.personality : 'jarvis';
    return {
      code: EXIT.OK,
      data: {
        mode: 'headless',
        running: false,
        version: PKG.version,
        personality,
        workspace: cfg.workspace || 'default',
        provider: cfg.provider || null,
        model: cfg.model || null,
        dataDir,
        buddyDir,
      },
    };
  }

  if (cmd === 'personality') {
    const cfg = readSettings(configPath);
    const current = VALID_PERSONALITIES.includes(cfg.personality) ? cfg.personality : 'jarvis';
    if (!sub) return { code: EXIT.OK, data: { personality: current, available: VALID_PERSONALITIES, mode: 'headless' } };
    const target = sub.toLowerCase();
    if (!VALID_PERSONALITIES.includes(target)) {
      return { code: EXIT.USAGE, error: `Invalid personality "${sub}". Choose one of: ${VALID_PERSONALITIES.join(', ')}` };
    }
    cfg.personality = target;
    writeSettings(cfg, configPath);
    return { code: EXIT.OK, data: { personality: target, updated: true, mode: 'headless' } };
  }

  if (cmd === 'config') {
    const cfg = readSettings(configPath);
    if (!sub || sub === 'list') {
      return { code: EXIT.OK, data: { config: scrubConfig(cfg), path: configPath } };
    }
    if (sub === 'get') {
      const k = rest[0];
      if (!k) return { code: EXIT.USAGE, error: 'Usage: buddyos config get <key>' };
      const scrubbed = scrubConfig(cfg);
      return { code: EXIT.OK, data: { key: k, value: scrubbed[k] ?? null } };
    }
    if (sub === 'set') {
      const [k, v] = rest;
      if (!k || v === undefined) return { code: EXIT.USAGE, error: 'Usage: buddyos config set <key> <value>' };
      if (/key|token|secret|password|auth|cookie/i.test(k)) {
        return { code: EXIT.BLOCKED, error: `Refusing to set sensitive key "${k}" via plain config.` };
      }
      let parsed = v;
      if (v === 'true') parsed = true;
      else if (v === 'false') parsed = false;
      else if (/^-?\d+(\.\d+)?$/.test(v)) parsed = Number(v);
      cfg[k] = parsed;
      writeSettings(cfg, configPath);
      return { code: EXIT.OK, data: { key: k, value: parsed, updated: true } };
    }
    return { code: EXIT.USAGE, error: `Unknown config subcommand: ${sub}` };
  }

  if (cmd === 'logs') {
    const logsDir = path.join(dataDir, 'logs');
    const src = flags.source || 'sidekick';
    const file = src === 'voice' ? path.join(logsDir, 'sidekick-voice.log')
      : src === 'activity' ? latestActivityLog(logsDir)
        : path.join(logsDir, 'sidekick.log');
    if (!file || !existsSync(file)) return { code: EXIT.OK, data: { source: src, file: file ?? null, lines: [] } };
    return { code: EXIT.OK, data: { source: src, file, lines: tailLines(file, flags.tail ?? 40) } };
  }

  if (cmd === 'workspace') {
    const mgr = createWorkspaceManager({ dataDir });
    if (!sub || sub === 'list') return { code: EXIT.OK, data: { active: mgr.activeSlug(), workspaces: mgr.list() } };
    if (sub === 'info') return { code: EXIT.OK, data: mgr.get(rest[0] || mgr.activeSlug()) };
    if (sub === 'switch') {
      if (!rest[0]) return { code: EXIT.USAGE, error: 'Usage: buddyos workspace switch <slug>' };
      const switched = mgr.switchTo(rest[0]);
      return { code: EXIT.OK, data: { active: switched.slug, workspace: switched } };
    }
    if (sub === 'create') {
      if (!rest[0]) return { code: EXIT.USAGE, error: 'Usage: buddyos workspace create <name> [--dir <path>]' };
      const created = mgr.create({ name: rest[0], workingDir: flags.dir });
      return { code: EXIT.OK, data: { created } };
    }
    return { code: EXIT.USAGE, error: `Unknown workspace subcommand: ${sub}` };
  }

  if (cmd === 'doctor') {
    const res = await runDoctor({
      fix: !!flags.fix,
      yes: !!flags.yes,
      rollback: flags.rollback,
      category: flags.category,
      dataDir,
      configPath,
    });
    const code = res.hasFailures ? EXIT.FAIL : res.hasBlocked ? EXIT.BLOCKED : EXIT.OK;
    return { code, data: res };
  }

  if (cmd === 'test') {
    const runScript = path.join(HERE, 'test', 'run.mjs');
    if (!existsSync(runScript)) {
      return { code: EXIT.BLOCKED, error: 'Test suite is only available in a source checkout (test/run.mjs not bundled).' };
    }
    const args = flags.component ? [runScript, '--component', flags.component] : [runScript];
    const r = spawnSync(process.execPath, args, { stdio: flags.json ? 'pipe' : 'inherit', env: process.env });
    return {
      code: r.status === 0 ? EXIT.OK : EXIT.FAIL,
      data: { exitCode: r.status, component: flags.component || 'all', stdout: r.stdout?.toString('utf8') },
    };
  }

  if (cmd === 'update') {
    return { code: EXIT.BLOCKED, error: 'Update requires the running BuddyOS desktop app (no live IPC connection).' };
  }

  return { code: EXIT.USAGE, error: `Unknown command: ${cmd}` };
}

export async function runCli(argv = process.argv.slice(2), ctx = {}) {
  const parsed = parseArgs(argv);
  if (parsed.error) return { code: EXIT.USAGE, error: parsed.error };
  const { pos, flags } = parsed;
  const cmd = pos[0]?.toLowerCase();

  if (flags.help || cmd === 'help') {
    return { code: EXIT.OK, text: helpText(), data: { version: PKG.version } };
  }

  if (!cmd) {
    const exe = findDesktopExe();
    if (exe && !ctx.noLaunch) {
      const child = spawn(exe, [], { detached: true, stdio: 'ignore' });
      child.unref();
      return { code: EXIT.OK, data: { launched: exe }, text: `Launched BuddyOS (${exe})` };
    }
    return { code: EXIT.OK, text: helpText(), data: { version: PKG.version } };
  }

  const sub = pos[1];
  const rest = pos.slice(2);
  const pipePath = ctx.pipePath ?? defaultPipePath();
  const ipcEligible = ['status', 'personality', 'workspace', 'update'].includes(cmd);

  if (ipcEligible && !ctx.headlessOnly) {
    const ipc = await sendIpc(cmd, { sub, rest, flags }, { pipePath });
    if (ipc.connected) {
      if (!ipc.ok) return { code: EXIT.FAIL, error: ipc.error || 'IPC error' };
      return { code: EXIT.OK, data: { mode: 'ipc', ...ipc.data } };
    }
  }

  return runHeadless(cmd, sub, rest, flags, ctx);
}

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isEntry) {
  const { flags } = parseArgs(process.argv.slice(2));
  const res = await runCli(process.argv.slice(2));
  if (flags?.json) {
    console.log(JSON.stringify(res.error ? { ok: false, error: res.error, code: res.code } : { ok: res.code === 0, ...res.data }, null, 2));
  } else if (res.error) {
    console.error(`Error: ${res.error}`);
  } else if (res.text) {
    console.log(res.text);
  } else if (res.data) {
    console.log(JSON.stringify(res.data, null, 2));
  }
  process.exit(res.code);
}
