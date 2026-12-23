// Regression test verifying BuddyOS v0.3.0 is completely free of @anthropic-ai/claude-agent-sdk
// and @kenkaiiii/ggcoder while keeping web tools, MCP client wrapper, and Anthropic API-key routing intact.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWebFetchTool, createWebSearchTool, runSideWebSearch } from '../web.mjs';
import { MCPClientManager } from '../mcp-client.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const sidecarDir = path.join(here, '..');

// 1. Neither package.json nor package-lock.json references the removed packages
const pkg = JSON.parse(fs.readFileSync(path.join(sidecarDir, 'package.json'), 'utf8'));
assert.ok(!pkg.dependencies['@anthropic-ai/claude-agent-sdk'], 'claude-agent-sdk absent from package.json');
assert.ok(!pkg.dependencies['@kenkaiiii/ggcoder'], 'ggcoder absent from package.json');
assert.ok(pkg.dependencies['@kenkaiiii/gg-agent'], 'gg-agent remains installed');
assert.ok(pkg.dependencies['@modelcontextprotocol/client'], 'Apache-2.0 MCP client present');

const lock = JSON.parse(fs.readFileSync(path.join(sidecarDir, 'package-lock.json'), 'utf8'));
const lockKeys = Object.keys(lock.packages ?? {});
assert.ok(!lockKeys.some((k) => k.includes('claude-agent-sdk')), 'claude-agent-sdk absent from package-lock.json');
assert.ok(!lockKeys.some((k) => k.includes('@kenkaiiii/ggcoder')), 'ggcoder absent from package-lock.json');

// 2. Native web_fetch enforces guardUrl safety checks and rejects non-HTTP protocols
const fetchTool = createWebFetchTool(undefined, { guardUrl: async (u) => (u.includes('blocked.test') ? 'Blocked for safety: test' : null) });
assert.equal(fetchTool.name, 'web_fetch');
await assert.rejects(() => fetchTool.execute({ url: 'file:///etc/passwd' }), /protocol/i);
await assert.rejects(() => fetchTool.execute({ url: 'http://blocked.test/secret' }), /Blocked for safety/);

// 3. Native web_search supports side search callback & Anthropic API-key validation
const searchTool = createWebSearchTool(undefined, async ({ query }) => ({ text: `Result for ${query}` }));
assert.equal(searchTool.name, 'web_search');
assert.equal(await searchTool.execute({ query: 'BuddyOS' }), 'Result for BuddyOS');
await assert.rejects(() => runSideWebSearch({ query: 'test' }, {}), /Missing Anthropic API key/);

// 4. Apache-2.0 MCPClientManager instantiates, handles invalid config safely, and disposes cleanly
const mgr = new MCPClientManager();
const badProbe = await mgr.probe({ name: 'bad' });
assert.equal(badProbe.ok, false);
assert.match(badProbe.error, /url or command/i);
const loginRes = await mgr.login();
assert.equal(loginRes.ok, false);
await mgr.dispose();

console.log('sdk-free tests: passed');
