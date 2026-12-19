// Stage 3 Adversarial Workspace Isolation Tests:
// - Conflicting synthetic facts ("Arin") across 3 workspaces
// - Repeated rapid switching + FTS5 + session history separation
// - Concurrent execution pinning (Project A active task isolated after switching to Project B)
// - Missing sessions dir, failed switch, and DB corruption recovery
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyos-adv-ws-'));
process.env.BUDDYOS_DATA_DIR = TMP;
process.on('exit', () => fs.rmSync(TMP, { recursive: true, force: true }));

const { createWorkspaceManager } = await import('../workspaces.mjs');
const { setActiveSessionsDir, newSession, saveSession, loadLatestSession } = await import('../store.mjs');
const { checkWorkspaceBoundary, SAFE, ASK } = await import('../safety.mjs');

const dataDir = path.join(TMP, 'BuddyOS', 'Data');
const mgr = createWorkspaceManager({ dataDir, defaultWorkingDir: path.join(TMP, 'BuddyOS') });

const wsA = mgr.create({ name: 'The Legend of Kali', instructions: 'Fiction mode only.' });
const wsB = mgr.create({ name: 'Techies Hub', instructions: 'Production Next.js mode.' });
const wsC = mgr.create({ name: 'Schoolwork', instructions: 'CBSE Class IX math.' });

// 1. Conflicting synthetic facts ("Arin")
mgr.switchTo(wsA.slug);
mgr.addFact('Arin is a fictional protagonist from Kuldhara.');
setActiveSessionsDir(mgr.sessionsDir());
const sessA = newSession('gemini', 'gemini-3.5-flash');
sessA.messages.push({ role: 'user', content: 'Draft Arin entering Kuldhara.' });
await saveSession(sessA);

mgr.switchTo(wsB.slug);
mgr.addFact('Arin is a Next.js webhook microservice deployed on Vercel.');
setActiveSessionsDir(mgr.sessionsDir());
const sessB = newSession('openai', 'gpt-5');
sessB.messages.push({ role: 'user', content: 'Debug Arin webhook 500 error.' });
await saveSession(sessB);

mgr.switchTo(wsC.slug);
mgr.addFact('Chapter 4 assignment: Arithmetic Progression exercises.');
setActiveSessionsDir(mgr.sessionsDir());

// 2. Rapid repeated switching (20x) + strict isolation verification
for (let i = 0; i < 10; i++) {
  mgr.switchTo(wsA.slug);
  setActiveSessionsDir(mgr.sessionsDir());
  const fa = mgr.searchFacts('Arin');
  assert.equal(fa.length, 1);
  assert.match(fa[0].text, /fictional protagonist/);
  assert.equal((await loadLatestSession())?.id, sessA.id);

  mgr.switchTo(wsB.slug);
  setActiveSessionsDir(mgr.sessionsDir());
  const fb = mgr.searchFacts('Arin');
  assert.equal(fb.length, 1);
  assert.match(fb[0].text, /webhook microservice/);
  assert.equal((await loadLatestSession())?.id, sessB.id);

  mgr.switchTo(wsC.slug);
  setActiveSessionsDir(mgr.sessionsDir());
  assert.equal(mgr.searchFacts('Arin').length, 0);
  assert.equal(await loadLatestSession(), null);
}

// 3. Concurrent execution pinning: Task A pinned to wsA while active workspace switches to wsB
mgr.switchTo(wsA.slug);
const pinnedSlug = wsA.slug;
const pinnedWorkdir = mgr.get(pinnedSlug).workingDir;
mgr.switchTo(wsB.slug);
assert.equal(mgr.activeSlug(), wsB.slug);
// Task A still queries its own pinned workspace & boundary
assert.match(mgr.searchFacts('Arin', 10, pinnedSlug)[0].text, /fictional protagonist/);
assert.equal(checkWorkspaceBoundary(path.join(pinnedWorkdir, 'scene.md'), pinnedWorkdir).level, SAFE);
assert.equal(checkWorkspaceBoundary(path.join(wsB.workingDir, 'route.ts'), pinnedWorkdir).level, ASK);

// 4. Simultaneous read-only handle during active write (WAL + busy_timeout)
const dbPathB = path.join(dataDir, 'workspaces', wsB.slug, 'memory.db');
const ro = new DatabaseSync(dbPathB, { readOnly: true });
mgr.addFact('Concurrent write test fact', wsB.slug);
const count = ro.prepare('SELECT COUNT(*) AS n FROM facts').get().n;
assert.ok(count >= 2, 'WAL allows concurrent read during write');
ro.close();

// 5. Missing sessions directory auto-recovery & failed switch safety
fs.rmSync(mgr.sessionsDir(wsC.slug), { recursive: true, force: true });
assert.ok(fs.existsSync(mgr.sessionsDir(wsC.slug)), 'missing sessionsDir recreated');
assert.throws(() => mgr.switchTo('does-not-exist'), /does not exist/);
assert.equal(mgr.activeSlug(), wsB.slug, 'failed switch leaves active workspace intact');

// 6. Corruption recovery
mgr.backupDb(wsA.slug);
mgr.close();
fs.writeFileSync(path.join(dataDir, 'workspaces', wsA.slug, 'memory.db'), 'corrupt-bytes');
mgr.switchTo(wsA.slug);
assert.equal(mgr.checkIntegrity(), true);
assert.ok(mgr.searchFacts('Arin').some((f) => f.text.includes('fictional protagonist')));

mgr.close();
console.log('adversarial workspace tests: passed');
