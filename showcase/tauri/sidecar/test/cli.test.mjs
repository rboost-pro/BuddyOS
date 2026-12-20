// Stage 3 CLI & IPC tests: argument parsing, exit codes, JSON output, headless execution, and live named-pipe IPC.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyos-cli-test-'));
process.env.BUDDYOS_DATA_DIR = TMP;
process.on('exit', () => fs.rmSync(TMP, { recursive: true, force: true }));

const { runCli, EXIT, parseArgs } = await import('../cli.mjs');
const { startIpcServer, sendIpc } = await import('../ipc.mjs');
const net = await import('node:net');

const dataDir = path.join(TMP, 'BuddyOS', 'Data');
fs.mkdirSync(path.join(dataDir, 'logs'), { recursive: true });
const configPath = path.join(dataDir, 'settings.json');
fs.writeFileSync(configPath, JSON.stringify({ personality: 'jarvis', provider: 'openai', model: 'gpt-5', apiKey: 'sk-secret' }));
fs.writeFileSync(path.join(dataDir, 'logs', 'sidekick.log'), 'line1\nline2\nline3\n');

const ctx = { dataDir, configPath, buddyDir: path.join(TMP, 'BuddyOS'), headlessOnly: true, noLaunch: true };

// 1. Argument parsing & exit codes
assert.equal((await runCli(['--bogus'], ctx)).code, EXIT.USAGE);
assert.equal((await runCli(['help'], ctx)).code, EXIT.OK);
assert.equal((await runCli(['personality', 'unknown'], ctx)).code, EXIT.USAGE);

// 2. Version & headless status
const ver = await runCli(['version', '--json'], ctx);
assert.equal(ver.code, EXIT.OK);
assert.equal(ver.data.product, 'BuddyOS');

const st = await runCli(['status', '--json'], ctx);
assert.equal(st.code, EXIT.OK);
assert.equal(st.data.mode, 'headless');
assert.equal(st.data.personality, 'jarvis');

// 3. Personality switch headless
const pSet = await runCli(['personality', 'ultron'], ctx);
assert.equal(pSet.code, EXIT.OK);
assert.equal(JSON.parse(fs.readFileSync(configPath, 'utf8')).personality, 'ultron');

// 4. Config redaction & block on sensitive keys
const cfgList = await runCli(['config', 'list'], ctx);
assert.equal(cfgList.data.config.apiKey, '<redacted>');
const cfgBlock = await runCli(['config', 'set', 'apiKey', '12345'], ctx);
assert.equal(cfgBlock.code, EXIT.BLOCKED);

// 5. Logs
const logs = await runCli(['logs', '--tail', '2'], ctx);
assert.deepEqual(logs.data.lines, ['line2', 'line3']);

// 6. Live named-pipe IPC path
const pipePath = process.platform === 'win32'
  ? `\\\\.\\pipe\\buddyos-test-${process.pid}`
  : path.join(TMP, 'test.sock');
const srv = await startIpcServer(async (cmd, args) => ({ running: true, cmd, args, personality: 'friday' }), pipePath);
try {
  const live = await runCli(['status'], { ...ctx, headlessOnly: false, pipePath });
  assert.equal(live.code, EXIT.OK);
  assert.equal(live.data.mode, 'ipc');
  assert.equal(live.data.running, true);
  assert.equal(live.data.personality, 'friday');

  // 7. Concurrent IPC requests (10x)
  const many = await Promise.all(Array.from({ length: 10 }, () => sendIpc('status', {}, { pipePath })));
  assert.ok(many.every((r) => r.connected && r.ok && r.data.running));

  // 8. Oversized IPC payload rejected cleanly
  const overResp = await new Promise((resolve) => {
    const sock = net.createConnection(pipePath, () => sock.write('x'.repeat(300 * 1024)));
    sock.once('data', (d) => { resolve(JSON.parse(d.toString('utf8').trim())); sock.destroy(); });
  });
  assert.equal(overResp.ok, false);
  assert.equal(overResp.error, 'request too large');
} finally {
  await srv.close();
}

// 9. Settings reliability: real JSON out (unicode, quotes, backslashes, nesting, empty), repeated updates,
//    existing keys preserved, and a fresh read (restart) sees exactly what was saved.
{
  const tricky = 'café "quoted" \\ back\\slash \\n literal — ünïcödé ✓';
  await runCli(['config', 'set', 'noteJahrvis', tricky], ctx);
  await runCli(['config', 'set', 'emptyNote', ''], ctx);
  const seed = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  assert.equal(seed.noteJahrvis, tricky, 'unicode/quotes/backslashes round-trip through JSON');
  assert.equal(seed.emptyNote, '', 'empty value preserved');
  assert.equal(seed.personality, 'ultron', 'existing settings preserved across updates');
  assert.equal(seed.provider, 'openai', 'unrelated keys untouched');
  assert.ok(fs.existsSync(`${configPath}.bak`), 'previous settings kept as .bak');
  // Repeated updates, then a restart-style re-read.
  await runCli(['config', 'set', 'noteJahrvis', 'second ✓'], ctx);
  await runCli(['personality', 'jarvis'], ctx);
  const again = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  assert.equal(again.noteJahrvis, 'second ✓');
  assert.equal(again.personality, 'jarvis');
  const st2 = await runCli(['status', '--json'], ctx);
  assert.equal(st2.data.personality, 'jarvis', 'restart reads the saved personality');
  const nested = await runCli(['config', 'set', 'nestedNote', '{"a":[1,2]}'], ctx);
  assert.equal(nested.data.value, '{"a":[1,2]}', 'a JSON-looking string value is stored as a string, not spliced in');
  assert.equal(JSON.parse(fs.readFileSync(configPath, 'utf8')).nestedNote, '{"a":[1,2]}');
}

console.log('cli tests: passed');
