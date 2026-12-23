// Minimal postinstall patch for @kenkaiiii/ggcoder@5.109.0 (AGPL-3.0-only).
// Preserves all of KenKaiii's GG Coder coding, web, and MCP capabilities (including full Readability/Markdown/PDF
// web_fetch, McpToolGuard, and OAuth) while stripping ONLY the optional proprietary @anthropic-ai/claude-agent-sdk
// dependency that BuddyOS does not use.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const sidecarDir = path.join(here, '..');
const nm = path.join(sidecarDir, 'node_modules');
const ggcoderDir = path.join(nm, '@kenkaiiii', 'ggcoder');
const ggcoderPkgPath = path.join(ggcoderDir, 'package.json');

if (!fs.existsSync(ggcoderPkgPath)) {
  console.log('[patch-ggcoder] @kenkaiiii/ggcoder not installed; skipping.');
  process.exit(0);
}

// 1. Remove @anthropic-ai/claude-agent-sdk from ggcoder's installed manifest so npm ls reports it absent.
const ggcoderPkg = JSON.parse(fs.readFileSync(ggcoderPkgPath, 'utf8'));
let changed = false;
if (ggcoderPkg.dependencies?.['@anthropic-ai/claude-agent-sdk']) {
  delete ggcoderPkg.dependencies['@anthropic-ai/claude-agent-sdk'];
  fs.writeFileSync(ggcoderPkgPath, JSON.stringify(ggcoderPkg, null, 2) + '\n');
  changed = true;
}

// 2. Patch the two optional Claude Code files that statically import @anthropic-ai/claude-agent-sdk.
const stubs = {
  'dist/core/claude-code/complete.js':
    `// Patched by BuddyOS scripts/patch-ggcoder.mjs: @anthropic-ai/claude-agent-sdk removed.\n` +
    `const sdkRemoved = async () => { throw new Error('Claude Code Agent SDK is disabled in this BuddyOS build.'); };\n` +
    `export const resolveClaudeCodeProcess = async () => null;\n` +
    `export const claudeCodeComplete = sdkRemoved;\n`,
  'dist/core/claude-code/live-session.js':
    `// Patched by BuddyOS scripts/patch-ggcoder.mjs: @anthropic-ai/claude-agent-sdk removed.\n` +
    `export class Channel { push() {} end() {} }\n` +
    `export const splitPending = (messages) => ({ prior: messages, pending: [] });\n` +
    `export const systemPrompt = (_messages, system) => system ?? '';\n` +
    `export class ClaudeCodeLiveSession { constructor() { throw new Error('Claude Code Agent SDK is disabled in this BuddyOS build.'); } }\n`,
};

for (const [rel, stub] of Object.entries(stubs)) {
  const full = path.join(ggcoderDir, rel);
  if (!fs.existsSync(full)) continue;
  const content = fs.readFileSync(full, 'utf8');
  if (content !== stub) {
    fs.writeFileSync(full, stub);
    changed = true;
  }
}

// 3. Remove @anthropic-ai/claude-agent-sdk (and any platform optional packages) from node_modules.
const anthropicDir = path.join(nm, '@anthropic-ai');
if (fs.existsSync(anthropicDir)) {
  for (const entry of fs.readdirSync(anthropicDir)) {
    if (entry === 'claude-agent-sdk' || entry.startsWith('claude-agent-sdk-')) {
      fs.rmSync(path.join(anthropicDir, entry), { recursive: true, force: true });
      changed = true;
    }
  }
}

console.log(`[patch-ggcoder] ${changed ? 'stripped @anthropic-ai/claude-agent-sdk while preserving @kenkaiiii/ggcoder@' + ggcoderPkg.version : 'already clean'}.`);
