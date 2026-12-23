// Regression test verifying BuddyOS preserves BOTH KenKaiii's @kenkaiiii/gg-agent AND @kenkaiiii/ggcoder
// while completely eliminating the proprietary @anthropic-ai/claude-agent-sdk dependency.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWebFetchTool, createWebSearchTool, runSideWebSearch } from '@kenkaiiii/ggcoder/web';
import { MCPClientManager } from '@kenkaiiii/ggcoder/mcp';

const here = path.dirname(fileURLToPath(import.meta.url));
const sidecarDir = path.join(here, '..');
const nm = path.join(sidecarDir, 'node_modules');

// 1. BuddyOS retains both gg-agent and ggcoder, and does NOT depend on claude-agent-sdk
const pkg = JSON.parse(fs.readFileSync(path.join(sidecarDir, 'package.json'), 'utf8'));
assert.ok(!pkg.dependencies['@anthropic-ai/claude-agent-sdk'], 'claude-agent-sdk absent from package.json');
assert.equal(pkg.dependencies['@kenkaiiii/gg-agent'], '5.109.0', 'gg-agent retained');
assert.equal(pkg.dependencies['@kenkaiiii/ggcoder'], '5.109.0', 'ggcoder retained');

// 2. Installed ggcoder manifest and node_modules are completely free of claude-agent-sdk
const ggcPkg = JSON.parse(fs.readFileSync(path.join(nm, '@kenkaiiii', 'ggcoder', 'package.json'), 'utf8'));
assert.ok(!ggcPkg.dependencies?.['@anthropic-ai/claude-agent-sdk'], 'claude-agent-sdk stripped from installed ggcoder');
assert.ok(!fs.existsSync(path.join(nm, '@anthropic-ai', 'claude-agent-sdk')), 'claude-agent-sdk removed from node_modules');

// 3. Patched ggcoder stubs contain zero SDK imports
for (const rel of ['dist/core/claude-code/complete.js', 'dist/core/claude-code/live-session.js']) {
  const src = fs.readFileSync(path.join(nm, '@kenkaiiii', 'ggcoder', rel), 'utf8');
  assert.ok(!src.includes("from \"@anthropic-ai/claude-agent-sdk\""), `${rel} must not import claude-agent-sdk`);
}

// 4. ggcoder/web and ggcoder/mcp exports load and function cleanly
const fetchTool = createWebFetchTool(undefined, { guardUrl: async () => null });
const searchTool = createWebSearchTool(undefined, async () => null);
assert.equal(fetchTool.name, 'web_fetch');
assert.equal(searchTool.name, 'web_search');
assert.equal(typeof runSideWebSearch, 'function');

const mgr = new MCPClientManager();
assert.equal(typeof mgr.connectAllDetailed, 'function');
assert.equal(typeof mgr.probe, 'function');
assert.equal(typeof mgr.login, 'function');
await mgr.dispose();

console.log('gg-preserved & sdk-free tests: passed');
