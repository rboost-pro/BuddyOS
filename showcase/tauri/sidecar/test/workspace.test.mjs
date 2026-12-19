// Stage 4B Workspace isolation & SQLite/FTS5 tests:
// - Creating isolated workspaces (The Legend of Kali, Techies Hub, Schoolwork, Default)
// - Deliberately conflicting facts across workspaces with zero leakage
// - FTS5 search & knowledge indexing + rebuildFts recovery
// - Backup (VACUUM INTO) & corruption quarantine/recovery
// - Legacy memory.json + sessions/ migration into Default workspace
// - Workspace boundary safety check
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyos-ws-test-'));
process.env.BUDDYOS_DATA_DIR = TMP;
process.on('exit', () => fs.rmSync(TMP, { recursive: true, force: true }));

const { createWorkspaceManager } = await import('../workspaces.mjs');
const { checkWorkspaceBoundary, SAFE, ASK } = await import('../safety.mjs');

const dataDir = path.join(TMP, 'BuddyOS', 'Data');
fs.mkdirSync(path.join(dataDir, 'sessions'), { recursive: true });
fs.writeFileSync(path.join(dataDir, 'memory.json'), JSON.stringify({
  version: 1,
  commitments: [{ id: 'c1', text: 'Legacy commitment', createdAt: 1000, status: 'open' }],
  facts: [{ id: 'f1', text: 'Legacy user fact', createdAt: 1000 }],
}));
fs.writeFileSync(path.join(dataDir, 'sessions', '20261218-100000-aaaaaa.json'), '{"version":1,"messages":[]}');

const mgr = createWorkspaceManager({ dataDir, defaultWorkingDir: path.join(TMP, 'BuddyOS') });

// 1. Default workspace migrates legacy memory.json + sessions non-destructively
assert.equal(mgr.activeSlug(), 'default');
assert.ok(mgr.listFacts().some((f) => f.text === 'Legacy user fact'));
assert.ok(fs.existsSync(path.join(dataDir, 'memory.json')), 'original memory.json preserved');
assert.ok(fs.existsSync(path.join(mgr.sessionsDir('default'), '20261218-100000-aaaaaa.json')));

// 2. Create project workspaces with conflicting facts
const kali = mgr.create({ name: 'The Legend of Kali', instructions: 'YA Sci-Fi Mythology Duology' });
const techies = mgr.create({ name: 'Techies Hub', instructions: 'Autonomous agent platform' });
const school = mgr.create({ name: 'Schoolwork', instructions: 'Class IX C CBSE' });

mgr.switchTo(kali.slug);
mgr.addFact('Primary focus is Abhimanyu Acharya and Kuldhara.');
mgr.indexFile('chapter1.md', 'The Hidden shall remember. Anantashraya awaits.');

mgr.switchTo(techies.slug);
mgr.addFact('Primary focus is Next.js App Router and requireReview queue.');
mgr.indexFile('README.md', 'Techies Hub deploys on Vercel with Redis.');

mgr.switchTo(school.slug);
mgr.addFact('Primary focus is RD Sharma Arithmetic Progression.');

// 3. Verify strict isolation (zero cross-workspace leakage)
mgr.switchTo(kali.slug);
assert.equal(mgr.listFacts().length, 1);
assert.match(mgr.listFacts()[0].text, /Abhimanyu/);
assert.equal(mgr.searchFacts('Next.js').length, 0, 'Techies Hub fact must not leak into Kali');
assert.equal(mgr.searchFacts('RD Sharma').length, 0, 'Schoolwork fact must not leak into Kali');
assert.equal(mgr.searchKnowledge('Anantashraya').length, 1);
assert.equal(mgr.searchKnowledge('Vercel').length, 0, 'Techies Hub knowledge must not leak into Kali');

mgr.switchTo(techies.slug);
assert.equal(mgr.listFacts().length, 1);
assert.match(mgr.listFacts()[0].text, /requireReview/);
assert.equal(mgr.searchFacts('Abhimanyu').length, 0);

// 4. Integrity check, backup, and FTS rebuild
assert.equal(mgr.checkIntegrity(), true);
const bak = mgr.backupDb();
assert.ok(fs.existsSync(bak));
mgr.rebuildFts();
assert.equal(mgr.searchFacts('requireReview').length, 1);

// 5. Corruption recovery: corrupt memory.db -> quarantines & restores from backup
mgr.close();
const dbFile = path.join(dataDir, 'workspaces', techies.slug, 'memory.db');
fs.writeFileSync(dbFile, 'not-a-sqlite-db');
mgr.switchTo(techies.slug);
assert.equal(mgr.checkIntegrity(), true);
assert.ok(mgr.listFacts().some((f) => f.text.includes('requireReview')), 'recovered from VACUUM INTO backup');

// 6. Workspace boundary safety check
assert.equal(checkWorkspaceBoundary(path.join(kali.workingDir, 'notes.md'), kali.workingDir).level, SAFE);
assert.equal(checkWorkspaceBoundary(path.join(techies.workingDir, 'secrets.txt'), kali.workingDir).level, ASK);

// 7. Session isolation across workspaces via setActiveSessionsDir
const store = await import('../store.mjs');
mgr.switchTo(kali.slug);
store.setActiveSessionsDir(mgr.sessionsDir());
const sKali = store.newSession('gemini', 'gemini-3.5-flash');
sKali.messages.push({ role: 'user', content: 'Kali secret plot' });
await store.saveSession(sKali);

mgr.switchTo(techies.slug);
store.setActiveSessionsDir(mgr.sessionsDir());
const loadedInTechies = await store.loadLatestSession();
assert.equal(loadedInTechies, null, 'Techies Hub must not load Kali session');

mgr.switchTo(kali.slug);
store.setActiveSessionsDir(mgr.sessionsDir());
const loadedInKali = await store.loadLatestSession();
assert.equal(loadedInKali?.id, sKali.id, 'Kali session persists across switch');

mgr.close();
console.log('workspace tests: passed');
