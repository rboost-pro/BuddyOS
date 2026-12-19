// BuddyOS Project-Scoped Workspaces: isolated memory (node:sqlite + FTS5), sessions, instructions,
// working directories, and knowledge index per project.
// Single-writer ownership: main sidecar owns the active workspace's DatabaseSync handle with WAL + busy_timeout.
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { BUDDYOS_DIR, DATA_DIR } from './datadir.mjs';

export const slugify = (name) => String(name ?? '')
  .toLowerCase()
  .normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 48) || 'workspace';

const SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA busy_timeout = 3000;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS facts (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'workspace',
  created_at INTEGER NOT NULL,
  updated_at INTEGER,
  used_at INTEGER
);

CREATE VIRTUAL TABLE IF NOT EXISTS facts_fts USING fts5(id UNINDEXED, text, tokenize='unicode61');

CREATE TABLE IF NOT EXISTS commitments (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  due INTEGER,
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  reminded_at INTEGER,
  done_at INTEGER,
  kind TEXT NOT NULL DEFAULT 'commitment',
  repeat TEXT,
  repeat_from INTEGER,
  last_done_at INTEGER,
  times_done INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_path TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  content TEXT NOT NULL,
  mtime_ms INTEGER NOT NULL,
  UNIQUE(file_path, chunk_index)
);

CREATE VIRTUAL TABLE IF NOT EXISTS knowledge_fts USING fts5(file_path, content, tokenize='unicode61');
`;

function ftsQuery(raw) {
  const tokens = String(raw ?? '').toLowerCase().match(/[a-z0-9]{2,}/g) ?? [];
  if (!tokens.length) return null;
  return [...new Set(tokens)].slice(0, 8).map((t) => `"${t}"`).join(' OR ');
}

export function createWorkspaceManager({ dataDir = DATA_DIR, defaultWorkingDir = BUDDYOS_DIR } = {}) {
  const registryFile = path.join(dataDir, 'workspaces.json');
  const workspacesRoot = path.join(dataDir, 'workspaces');
  let activeDb = null;
  let activeDbSlug = null;

  function loadRegistry() {
    mkdirSync(workspacesRoot, { recursive: true });
    let reg = null;
    try { reg = JSON.parse(readFileSync(registryFile, 'utf8')); } catch {}
    if (!reg || reg.version !== 1 || typeof reg.workspaces !== 'object') {
      const now = Date.now();
      reg = {
        version: 1,
        active: 'default',
        workspaces: {
          default: {
            slug: 'default',
            name: 'Default',
            workingDir: defaultWorkingDir,
            instructions: '',
            personality: null,
            allowActions: null,
            createdAt: now,
            lastActiveAt: now,
          },
        },
      };
      saveRegistry(reg);
    }
    return reg;
  }

  function saveRegistry(reg) {
    mkdirSync(path.dirname(registryFile), { recursive: true });
    const tmp = `${registryFile}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify(reg, null, 2), { mode: 0o600 });
    renameSync(tmp, registryFile);
  }

  function wsDir(slug) {
    return path.join(workspacesRoot, slug);
  }

  function openDb(slug) {
    if (activeDb && activeDbSlug === slug) return activeDb;
    closeDb();
    const dir = wsDir(slug);
    mkdirSync(path.join(dir, 'sessions'), { recursive: true });
    const dbPath = path.join(dir, 'memory.db');
    const isNew = !existsSync(dbPath);
    let db;
    try {
      db = new DatabaseSync(dbPath);
      db.exec(SCHEMA_SQL);
      const check = db.prepare('PRAGMA integrity_check').get();
      if (check?.integrity_check !== 'ok') throw new Error(`integrity_check=${check?.integrity_check}`);
    } catch (e) {
      try { db?.close(); } catch {}
      if (existsSync(dbPath)) {
        const quarantine = `${dbPath}.corrupt-${Date.now()}`;
        renameSync(dbPath, quarantine);
      }
      const baks = readdirSync(dir).filter((f) => f.startsWith('memory.db.bak-')).sort().reverse();
      if (baks[0]) copyFileSync(path.join(dir, baks[0]), dbPath);
      db = new DatabaseSync(dbPath);
      db.exec(SCHEMA_SQL);
    }
    if (isNew && slug === 'default') migrateLegacyIntoDefault(db, dir);
    activeDb = db;
    activeDbSlug = slug;
    return db;
  }

  function closeDb() {
    if (activeDb) {
      try { activeDb.close(); } catch {}
      activeDb = null;
      activeDbSlug = null;
    }
  }

  /** Non-destructive import of ~/BuddyOS/Data/memory.json and sessions/ into Default workspace. */
  function migrateLegacyIntoDefault(db, defaultWsDir) {
    const legacyMem = path.join(dataDir, 'memory.json');
    if (existsSync(legacyMem)) {
      try {
        const m = JSON.parse(readFileSync(legacyMem, 'utf8'));
        const insFact = db.prepare('INSERT OR IGNORE INTO facts (id, text, scope, created_at, updated_at, used_at) VALUES (?, ?, ?, ?, ?, ?)');
        const insFts = db.prepare('INSERT INTO facts_fts (id, text) VALUES (?, ?)');
        db.exec('BEGIN');
        for (const f of m.facts ?? []) {
          if (!f?.id || !f?.text) continue;
          insFact.run(f.id, f.text, 'workspace', f.createdAt ?? Date.now(), f.updatedAt ?? null, f.usedAt ?? null);
          insFts.run(f.id, f.text);
        }
        const insComm = db.prepare('INSERT OR IGNORE INTO commitments (id, text, due, created_at, status, reminded_at, done_at, kind, repeat, repeat_from, last_done_at, times_done) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        for (const c of m.commitments ?? []) {
          if (!c?.id || !c?.text) continue;
          insComm.run(c.id, c.text, c.due ?? null, c.createdAt ?? Date.now(), c.status ?? 'open', c.remindedAt ?? null, c.doneAt ?? null, c.kind ?? 'commitment', c.repeat ?? null, c.repeatFrom ?? null, c.lastDoneAt ?? null, c.timesDone ?? 0);
        }
        db.exec('COMMIT');
      } catch {
        try { db.exec('ROLLBACK'); } catch {}
      }
    }
    const legacySessions = path.join(dataDir, 'sessions');
    if (existsSync(legacySessions)) {
      const dstSessions = path.join(defaultWsDir, 'sessions');
      mkdirSync(dstSessions, { recursive: true });
      for (const f of readdirSync(legacySessions)) {
        if (!f.endsWith('.json') && !f.endsWith('.jsonl')) continue;
        const dst = path.join(dstSessions, f);
        if (!existsSync(dst)) copyFileSync(path.join(legacySessions, f), dst);
      }
    }
  }

  function activeSlug() {
    return loadRegistry().active;
  }

  function list() {
    const reg = loadRegistry();
    return Object.values(reg.workspaces).sort((a, b) => (b.lastActiveAt ?? 0) - (a.lastActiveAt ?? 0));
  }

  function get(slug) {
    const reg = loadRegistry();
    return reg.workspaces[slug] ?? null;
  }

  function create({ name, workingDir, instructions = '', personality = null, allowActions = null }) {
    const reg = loadRegistry();
    const base = slugify(name);
    let slug = base;
    for (let i = 2; reg.workspaces[slug]; i++) slug = `${base}-${i}`;
    const now = Date.now();
    const ws = {
      slug,
      name: String(name ?? slug).trim().slice(0, 80),
      workingDir: workingDir ? path.resolve(workingDir) : path.join(wsDir(slug), 'files'),
      instructions: String(instructions ?? '').slice(0, 4000),
      personality,
      allowActions,
      createdAt: now,
      lastActiveAt: now,
    };
    mkdirSync(ws.workingDir, { recursive: true });
    reg.workspaces[slug] = ws;
    saveRegistry(reg);
    openDb(slug);
    return ws;
  }

  function switchTo(slug) {
    const reg = loadRegistry();
    const target = reg.workspaces[slug];
    if (!target) throw new Error(`Workspace "${slug}" does not exist.`);
    closeDb();
    reg.active = slug;
    target.lastActiveAt = Date.now();
    saveRegistry(reg);
    openDb(slug);
    return target;
  }

  function update(slug, patch = {}) {
    const reg = loadRegistry();
    const ws = reg.workspaces[slug];
    if (!ws) return null;
    if (patch.name !== undefined) ws.name = String(patch.name).trim().slice(0, 80);
    if (patch.workingDir !== undefined) ws.workingDir = path.resolve(patch.workingDir);
    if (patch.instructions !== undefined) ws.instructions = String(patch.instructions).slice(0, 4000);
    if (patch.personality !== undefined) ws.personality = patch.personality;
    if (patch.allowActions !== undefined) ws.allowActions = patch.allowActions;
    saveRegistry(reg);
    return ws;
  }

  function db(slug = activeSlug()) {
    return openDb(slug);
  }

  function addFact(text, slug = activeSlug()) {
    const d = db(slug);
    const clean = String(text).trim().replace(/\s+/g, ' ').slice(0, 500);
    if (!clean) throw new Error('Fact cannot be empty.');
    const id = `f${randomBytes(3).toString('hex')}`;
    const now = Date.now();
    d.exec('BEGIN');
    try {
      d.prepare('INSERT INTO facts (id, text, scope, created_at) VALUES (?, ?, ?, ?)').run(id, clean, 'workspace', now);
      d.prepare('INSERT INTO facts_fts (id, text) VALUES (?, ?)').run(id, clean);
      d.exec('COMMIT');
    } catch (e) {
      d.exec('ROLLBACK');
      throw e;
    }
    return { id, text: clean, createdAt: now };
  }

  function listFacts(slug = activeSlug()) {
    return db(slug).prepare('SELECT id, text, scope, created_at AS createdAt, updated_at AS updatedAt, used_at AS usedAt FROM facts ORDER BY created_at DESC').all();
  }

  function searchFacts(query, limit = 20, slug = activeSlug()) {
    const d = db(slug);
    const q = ftsQuery(query);
    if (!q) return d.prepare('SELECT id, text, created_at AS createdAt FROM facts ORDER BY COALESCE(updated_at, created_at) DESC LIMIT ?').all(limit);
    return d.prepare('SELECT f.id, f.text, f.created_at AS createdAt FROM facts_fts JOIN facts f ON f.id = facts_fts.id WHERE facts_fts MATCH ? ORDER BY bm25(facts_fts) LIMIT ?').all(q, limit);
  }

  function forgetFact(id, slug = activeSlug()) {
    const d = db(slug);
    d.exec('BEGIN');
    try {
      const res = d.prepare('DELETE FROM facts WHERE id = ?').run(id);
      d.prepare('DELETE FROM facts_fts WHERE id = ?').run(id);
      d.exec('COMMIT');
      return res.changes > 0;
    } catch (e) {
      d.exec('ROLLBACK');
      throw e;
    }
  }

  function indexFile(filePath, content, mtimeMs = Date.now(), slug = activeSlug()) {
    const d = db(slug);
    const chunks = [];
    const text = String(content ?? '');
    for (let i = 0; i < text.length; i += 1200) chunks.push(text.slice(i, i + 1200));
    if (!chunks.length) chunks.push('');
    d.exec('BEGIN');
    try {
      d.prepare('DELETE FROM knowledge_chunks WHERE file_path = ?').run(filePath);
      d.prepare('DELETE FROM knowledge_fts WHERE file_path = ?').run(filePath);
      const insChunk = d.prepare('INSERT INTO knowledge_chunks (file_path, chunk_index, content, mtime_ms) VALUES (?, ?, ?, ?)');
      const insFts = d.prepare('INSERT INTO knowledge_fts (file_path, content) VALUES (?, ?)');
      chunks.forEach((c, idx) => {
        insChunk.run(filePath, idx, c, mtimeMs);
        insFts.run(filePath, c);
      });
      d.exec('COMMIT');
    } catch (e) {
      d.exec('ROLLBACK');
      throw e;
    }
    return chunks.length;
  }

  function searchKnowledge(query, limit = 10, slug = activeSlug()) {
    const q = ftsQuery(query);
    if (!q) return [];
    return db(slug).prepare('SELECT file_path AS filePath, content FROM knowledge_fts WHERE knowledge_fts MATCH ? ORDER BY bm25(knowledge_fts) LIMIT ?').all(q, limit);
  }

  function rebuildFts(slug = activeSlug()) {
    const d = db(slug);
    d.exec('BEGIN');
    try {
      d.exec('DELETE FROM facts_fts; INSERT INTO facts_fts (id, text) SELECT id, text FROM facts;');
      d.exec('DELETE FROM knowledge_fts; INSERT INTO knowledge_fts (file_path, content) SELECT file_path, content FROM knowledge_chunks;');
      d.exec('COMMIT');
    } catch (e) {
      d.exec('ROLLBACK');
      throw e;
    }
  }

  function backupDb(slug = activeSlug()) {
    const d = db(slug);
    const bak = path.join(wsDir(slug), `memory.db.bak-${Date.now()}`);
    d.exec(`VACUUM INTO '${bak.replace(/'/g, "''")}'`);
    return bak;
  }

  function checkIntegrity(slug = activeSlug()) {
    const d = db(slug);
    const row = d.prepare('PRAGMA integrity_check').get();
    return row?.integrity_check === 'ok';
  }

  function sessionsDir(slug = activeSlug()) {
    const dir = path.join(wsDir(slug), 'sessions');
    mkdirSync(dir, { recursive: true });
    return dir;
  }

  return {
    activeSlug,
    list,
    get,
    create,
    switchTo,
    update,
    sessionsDir,
    addFact,
    listFacts,
    searchFacts,
    forgetFact,
    indexFile,
    searchKnowledge,
    rebuildFts,
    backupDb,
    checkIntegrity,
    close: closeDb,
  };
}
