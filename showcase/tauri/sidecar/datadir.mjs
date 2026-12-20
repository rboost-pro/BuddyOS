// Where BuddyOS keeps everything: ~/BuddyOS with Agents/, Skills/, and Data/ (settings, memory, sessions, logs,
// usage, jobs, MCP servers, sync state, workspaces). Sign-in stays in ~/.gg/auth.json (shared with GG Coder).
// Non-destructive migration: copies from ~/Roamies/Data (or legacy ~/.gg/sidekick) into ~/BuddyOS/Data, verifies
// byte sizes, SHA-256 hashes, JSON readability, and DPAPI secret readability, writes migration.json in ~/BuddyOS/Data,
// and leaves the original Roamies directory completely untouched.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chmodSync, closeSync, copyFileSync, existsSync, fsyncSync, mkdirSync, openSync, readdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SKIP = (name) => name === '.DS_Store' || name.endsWith('.tmp') || name === 'MOVED.txt';
const TMP = /^\.Data-(\d+)\.tmp$/;

export const baseDir = (env = process.env) => env.BUDDYOS_DATA_DIR || env.ROAMIES_DATA_DIR || os.homedir();

/**
 * Fail-safe for disposable test runs: when BUDDYOS_ISOLATED_TEST is set, the run must say where its data goes
 * (BUDDYOS_DATA_DIR/ROAMIES_DATA_DIR), and that place must be inside BUDDYOS_TEST_ROOT when one is given and
 * must never be the real home folder. Returns why not, or null when the run is safely isolated (or not a test run).
 * Checked before any migration or write, so a stray test launch fails loudly instead of touching real user data.
 */
export function isolationProblem(env = process.env) {
  if (!env.BUDDYOS_ISOLATED_TEST) return null;
  const base = env.BUDDYOS_DATA_DIR || env.ROAMIES_DATA_DIR;
  if (!base) return 'BUDDYOS_ISOLATED_TEST is set but BUDDYOS_DATA_DIR is not: refusing to run against the real user data directory. Set BUDDYOS_DATA_DIR (and USERPROFILE/LOCALAPPDATA) to a disposable folder first.';
  const resolved = path.resolve(base);
  if (env.BUDDYOS_TEST_ROOT) {
    const root = path.resolve(env.BUDDYOS_TEST_ROOT);
    if (resolved !== root && !resolved.startsWith(root + path.sep)) return `BUDDYOS_DATA_DIR (${resolved}) is outside BUDDYOS_TEST_ROOT (${root}): refusing to run. Point both at the same disposable test folder.`;
  }
  if (resolved === path.resolve(os.homedir())) return `BUDDYOS_DATA_DIR resolves to the real home folder (${resolved}): refusing to run an isolated test against real user data.`;
  return null;
}
export const buddyDir = (env = process.env) => path.join(baseDir(env), 'BuddyOS');
export const roamiesDir = (env = process.env) => path.join(baseDir(env), 'Roamies');

// Legacy layout: ~/.gg/sidekick and ~/.gg/sidekick.json, or <DATA_DIR>/sidekick(.json) in tests.
export const oldBase = (env = process.env) => env.BUDDYOS_DATA_DIR || env.ROAMIES_DATA_DIR || path.join(os.homedir(), '.gg');

/** Every path, new and prior: `base` holds BuddyOS/ and Roamies/, `old` holds legacy sidekick/ and sidekick.json. */
export function layout(base, old) {
  const root = path.join(base, 'BuddyOS');
  const roamiesRoot = path.join(base, 'Roamies');
  return {
    root,
    dir: path.join(root, 'Data'),
    config: path.join(root, 'Data', 'settings.json'),
    roamiesRoot,
    roamiesDir: path.join(roamiesRoot, 'Data'),
    roamiesConfig: path.join(roamiesRoot, 'Data', 'settings.json'),
    oldDir: path.join(old, 'sidekick'),
    oldConfig: path.join(old, 'sidekick.json'),
  };
}

const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const isDir = (p) => { try { return statSync(p).isDirectory(); } catch { return false; } };
const sha256File = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
const parses = (file) => { try { JSON.parse(readFileSync(file, 'utf8')); return true; } catch { return false; } };

function planFromRoamies(roamiesDataDir) {
  const out = [];
  const walk = (from, rel) => {
    for (const e of readdirSync(from, { withFileTypes: true })) {
      if (SKIP(e.name)) continue;
      const src = path.join(from, e.name), dst = rel ? path.join(rel, e.name) : e.name;
      if (e.isDirectory()) { out.push([src, dst, true]); walk(src, dst); }
      else if (e.isFile()) out.push([src, dst, false]);
    }
  };
  if (isDir(roamiesDataDir)) walk(roamiesDataDir, '');
  return out;
}

function planFromLegacy(L) {
  const out = [];
  const walk = (from, rel) => {
    for (const e of readdirSync(from, { withFileTypes: true })) {
      if (SKIP(e.name)) continue;
      const src = path.join(from, e.name), dst = rel ? path.join(rel, e.name) : e.name;
      if (e.isDirectory()) { out.push([src, dst, true]); walk(src, dst); }
      else if (e.isFile()) out.push([src, dst, false]);
    }
  };
  if (isDir(L.oldDir)) walk(L.oldDir, '');
  if (existsSync(L.oldConfig)) out.push([L.oldConfig, 'settings.json', false]);
  if (existsSync(`${L.oldConfig}.bak`)) out.push([`${L.oldConfig}.bak`, 'settings.json.bak', false]);
  return out;
}

function copyOne(src, dst) {
  copyFileSync(src, dst);
  chmodSync(dst, 0o600);
  const st = statSync(src);
  const fd = openSync(dst, 'r+');
  try { fsyncSync(fd); } finally { closeSync(fd); }
  utimesSync(dst, st.atime, st.mtime);
}

/** Verifies byte size, SHA-256 hash, and JSON parseability for critical JSON files. */
function verify(files, tmp) {
  let verifiedBytes = 0;
  let fileCount = 0;
  for (const [src, rel, dir] of files) {
    const dst = path.join(tmp, rel);
    if (dir) { if (!isDir(dst)) throw new Error(`${rel} is missing from the copy`); continue; }
    if (!existsSync(dst)) throw new Error(`${rel} is missing from the copy`);
    const srcSize = statSync(src).size;
    const dstSize = statSync(dst).size;
    if (dstSize !== srcSize) throw new Error(`${rel} didn't copy whole`);
    if (sha256File(dst) !== sha256File(src)) throw new Error(`${rel} checksum mismatch`);
    const isJsonCheck = rel === 'memory.json' || rel === 'settings.json' || rel === 'secrets.json'
      || (rel.startsWith(`sessions${path.sep}`) && rel.endsWith('.json'))
      || (rel.startsWith('sessions/') && rel.endsWith('.json'));
    if (isJsonCheck && parses(src) && !parses(dst)) throw new Error(`${rel} doesn't read back`);
    verifiedBytes += dstSize;
    fileCount++;
  }
  return { fileCount, verifiedBytes };
}

/** Default Windows DPAPI verifier: confirms encrypted blobs in secrets.json unprotect under current user without returning plaintext. */
export function verifyDpapiSecretsFile(secretsFile, unprotectFn = null) {
  if (!existsSync(secretsFile)) return { checked: false, reason: 'no secrets.json', total: 0, verified: 0, failed: [] };
  let obj;
  try { obj = JSON.parse(readFileSync(secretsFile, 'utf8')); } catch {
    return { checked: true, reason: 'unparseable secrets.json', total: 0, verified: 0, failed: ['<file>'] };
  }
  const entries = Object.entries(obj || {}).filter(([, v]) => typeof v === 'string' && v.length > 0);
  if (!entries.length) return { checked: true, total: 0, verified: 0, failed: [] };

  const unprotect = unprotectFn ?? ((blob) => {
    if (process.platform !== 'win32') return true;
    const ps = "$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; $i=[Console]::In.ReadToEnd().Trim(); $null=[Security.Cryptography.ProtectedData]::Unprotect([Convert]::FromBase64String($i),$null,'CurrentUser'); 'OK'";
    const out = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', ps], {
      input: blob, encoding: 'utf8', windowsHide: true, timeout: 15000,
    }).trim();
    return out === 'OK';
  });

  if (process.platform !== 'win32' && !unprotectFn) {
    return { checked: false, reason: 'non-windows', total: entries.length, verified: 0, failed: [] };
  }

  let verified = 0;
  const failed = [];
  for (const [key, blob] of entries) {
    try {
      if (unprotect(blob)) verified++;
      else failed.push(key);
    } catch {
      failed.push(key);
    }
  }
  return { checked: true, total: entries.length, verified, failed };
}

/**
 * Copies existing data into BuddyOS/Data non-destructively:
 * - Prefers ~/Roamies/Data if present; falls back to legacy ~/.gg/sidekick.
 * - Never deletes, renames, or writes into the source directory.
 * - Verifies size, SHA-256, JSON readability, and DPAPI secret readability.
 * - If `force` is true and BuddyOS/Data exists, backs it up to BuddyOS/Data.bak-<ts> first.
 */
export function migrateData({
  base = baseDir(),
  old = oldBase(),
  agent = false,
  force = false,
  verifySecrets = null,
  log = (m) => console.error(`[datadir] ${m}`),
  afterCopy,
} = {}) {
  const L = layout(base, old);
  const paths = { root: L.root, dir: L.dir, config: L.config, legacy: false, migrated: false, source: null, receipt: null };
  const hasRoamies = isDir(L.roamiesDir);
  const hasLegacy = isDir(L.oldDir) || existsSync(L.oldConfig);

  if (existsSync(L.dir) && !force) return paths;
  if (!hasRoamies && !hasLegacy) return paths;

  const sourceKind = hasRoamies ? 'roamies' : 'legacy';
  const fallback = hasRoamies
    ? { ...paths, dir: L.roamiesDir, config: L.roamiesConfig, legacy: true, source: 'roamies' }
    : { ...paths, dir: L.oldDir, config: L.oldConfig, legacy: true, source: 'legacy' };

  if (agent) return fallback;

  let tmp = null;
  let backupDir = null;
  try {
    mkdirSync(L.root, { recursive: true });
    for (const n of readdirSync(L.root)) {
      const m = TMP.exec(n);
      if (m && (Number(m[1]) === process.pid || !alive(Number(m[1])))) {
        rmSync(path.join(L.root, n), { recursive: true, force: true });
      }
    }
    tmp = path.join(L.root, `.Data-${process.pid}.tmp`);
    mkdirSync(tmp, { mode: 0o700 });

    const files = hasRoamies ? planFromRoamies(L.roamiesDir) : planFromLegacy(L);
    for (const [src, rel, dir] of files) {
      const dst = path.join(tmp, rel);
      if (dir) mkdirSync(dst, { recursive: true, mode: 0o700 });
      else copyOne(src, dst);
    }
    afterCopy?.(tmp);

    const { fileCount, verifiedBytes } = verify(files, tmp);
    const dpapi = verifyDpapiSecretsFile(path.join(tmp, 'secrets.json'), verifySecrets);
    const receipt = {
      version: 1,
      sourceKind,
      sourceDir: hasRoamies ? L.roamiesDir : L.oldDir,
      migratedAt: new Date().toISOString(),
      fileCount,
      verifiedBytes,
      checksumsOk: true,
      dpapi,
      status: dpapi.failed.length ? 'partial_dpapi' : 'ok',
    };
    writeFileSync(path.join(tmp, 'migration.json'), JSON.stringify(receipt, null, 2), { mode: 0o600 });

    if (existsSync(L.dir) && force) {
      backupDir = path.join(L.root, `Data.bak-${Date.now()}`);
      renameSync(L.dir, backupDir);
    }
    renameSync(tmp, L.dir);
    tmp = null;

    log(`copied and verified ${fileCount} file(s) from ${receipt.sourceDir} to ${L.dir} (dpapi: ${dpapi.verified}/${dpapi.total})`);
    return { ...paths, migrated: true, source: sourceKind, receipt, backupDir };
  } catch (e) {
    if (tmp) rmSync(tmp, { recursive: true, force: true });
    if (backupDir && !existsSync(L.dir) && existsSync(backupDir)) {
      try { renameSync(backupDir, L.dir); } catch {}
    }
    log(`couldn't migrate data to ${L.dir}, keeping ${fallback.dir}: ${e.message}`);
    return fallback;
  }
}

const cache = new Map();
/** Paths for the current home (or BUDDYOS_DATA_DIR / ROAMIES_DATA_DIR), migrating non-destructively on first use. */
export function dataPaths(env = process.env) {
  const problem = isolationProblem(env);
  if (problem) throw new Error(problem);
  const base = baseDir(env);
  if (!cache.has(base)) cache.set(base, migrateData({ base, old: oldBase(env), agent: !!(env.BUDDYOS_AGENT || env.ROAMIES_AGENT) }));
  return cache.get(base);
}

const here = dataPaths();
export const BUDDYOS_DIR = here.root;
export const ROAMIES_DIR = here.root; // compatibility alias until Stage 3 rebrands all callers
export const DATA_DIR = here.dir;
export const CONFIG_PATH = here.config;
