// Hardened postinstall patch for @kenkaiiii/ggcoder@5.109.0 (AGPL-3.0-only).
// Preserves all of KenKaiii's GG Coder coding, web, and MCP capabilities (including full Readability/Markdown/PDF
// web_fetch, McpToolGuard, and OAuth) while stripping ONLY the optional proprietary @anthropic-ai/claude-agent-sdk
// dependency that BuddyOS does not use.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EXPECTED_VERSION = '5.109.0';
const SDK_NAME = '@anthropic-ai/claude-agent-sdk';
const STUB_MARKER = '// Patched by BuddyOS scripts/patch-ggcoder.mjs: @anthropic-ai/claude-agent-sdk removed.';

const TARGETS = {
  'dist/core/claude-code/complete.js': {
    expectMarker: SDK_NAME,
    expectExports: ['claudeCodeComplete', 'resolveClaudeCodeProcess'],
    stub:
      `${STUB_MARKER}\n` +
      `const sdkRemoved = async () => { throw new Error('Claude Code Agent SDK is disabled in this BuddyOS build.'); };\n` +
      `export const resolveClaudeCodeProcess = async () => null;\n` +
      `export const claudeCodeComplete = sdkRemoved;\n`,
  },
  'dist/core/claude-code/live-session.js': {
    expectMarker: SDK_NAME,
    expectExports: ['Channel', 'splitPending', 'systemPrompt', 'ClaudeCodeLiveSession'],
    stub:
      `${STUB_MARKER}\n` +
      `export class Channel { push() {} end() {} }\n` +
      `export const splitPending = (messages) => ({ prior: messages, pending: [] });\n` +
      `export const systemPrompt = (_messages, system) => system ?? '';\n` +
      `export class ClaudeCodeLiveSession { constructor() { throw new Error('Claude Code Agent SDK is disabled in this BuddyOS build.'); } }\n`,
  },
};

function fail(msg) {
  throw new Error(`[patch-ggcoder] ${msg}`);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const sidecarDir = path.join(here, '..');
const nm = path.join(sidecarDir, 'node_modules');
const ggcoderDir = path.join(nm, '@kenkaiiii', 'ggcoder');
const ggcoderPkgPath = path.join(ggcoderDir, 'package.json');

if (!fs.existsSync(nm)) {
  console.log('[patch-ggcoder] no node_modules present (lockfile-only run); skipping.');
  process.exit(0);
}
if (!fs.existsSync(ggcoderPkgPath)) {
  fail(`@kenkaiiii/ggcoder not found at ${ggcoderPkgPath}`);
}

const rawPkg = fs.readFileSync(ggcoderPkgPath, 'utf8');
let ggcoderPkg;
try {
  ggcoderPkg = JSON.parse(rawPkg);
} catch (err) {
  fail(`Invalid JSON in ${ggcoderPkgPath}: ${err.message}`);
}

// 1. Assert exact package name and version.
if (ggcoderPkg.name !== '@kenkaiiii/ggcoder' || ggcoderPkg.version !== EXPECTED_VERSION) {
  fail(`Expected @kenkaiiii/ggcoder@${EXPECTED_VERSION}, found ${ggcoderPkg.name}@${ggcoderPkg.version}. Refusing to patch an unexpected version.`);
}

// 2. Assert expected package structure & exports before mutating anything.
if (!ggcoderPkg.exports?.['./web'] || !ggcoderPkg.exports?.['./mcp']) {
  fail(`Unexpected package.json exports layout in @kenkaiiii/ggcoder@${EXPECTED_VERSION}.`);
}
const hasSdkDep = typeof ggcoderPkg.dependencies?.[SDK_NAME] === 'string';
const fileStates = new Map();
for (const [rel, spec] of Object.entries(TARGETS)) {
  const full = path.join(ggcoderDir, rel);
  if (!fs.existsSync(full)) {
    fail(`Missing expected module ${rel} in @kenkaiiii/ggcoder@${EXPECTED_VERSION}.`);
  }
  const content = fs.readFileSync(full, 'utf8');
  const alreadyPatched = content === spec.stub;
  if (!alreadyPatched) {
    if (!content.includes(spec.expectMarker)) {
      fail(`Unexpected contents in ${rel} (missing marker "${spec.expectMarker}"). Refusing to overwrite.`);
    }
    for (const exp of spec.expectExports) {
      if (!content.includes(exp)) {
        fail(`Unexpected exports in ${rel} (missing "${exp}"). Refusing to overwrite.`);
      }
    }
  }
  fileStates.set(full, { original: content, next: spec.stub, alreadyPatched });
}

// 3. Apply changes with in-memory backup & rollback on any error.
const backups = new Map();
let changed = false;

try {
  if (hasSdkDep) {
    backups.set(ggcoderPkgPath, rawPkg);
    delete ggcoderPkg.dependencies[SDK_NAME];
    fs.writeFileSync(ggcoderPkgPath, JSON.stringify(ggcoderPkg, null, 2) + '\n');
    changed = true;
  }

  for (const [full, st] of fileStates.entries()) {
    if (st.alreadyPatched) continue;
    backups.set(full, st.original);
    fs.writeFileSync(full, st.next);
    changed = true;
  }

  // Delete strictly claude-agent-sdk / claude-agent-sdk-* inside node_modules/@anthropic-ai.
  const anthropicDir = path.join(nm, '@anthropic-ai');
  if (fs.existsSync(anthropicDir)) {
    for (const entry of fs.readdirSync(anthropicDir)) {
      if (entry === 'claude-agent-sdk' || entry.startsWith('claude-agent-sdk-')) {
        fs.rmSync(path.join(anthropicDir, entry), { recursive: true, force: true });
        changed = true;
      }
    }
  }

  // 4. Post-patch validation.
  const verifyPkg = JSON.parse(fs.readFileSync(ggcoderPkgPath, 'utf8'));
  if (verifyPkg.dependencies?.[SDK_NAME]) {
    fail(`Post-patch validation failed: ${SDK_NAME} still listed in ggcoder dependencies.`);
  }
  for (const [full, st] of fileStates.entries()) {
    const actual = fs.readFileSync(full, 'utf8');
    if (actual !== st.next) {
      fail(`Post-patch validation failed: unexpected contents in ${path.relative(ggcoderDir, full)}.`);
    }
  }
  if (fs.existsSync(path.join(nm, '@anthropic-ai', 'claude-agent-sdk'))) {
    fail(`Post-patch validation failed: ${SDK_NAME} directory still exists in node_modules.`);
  }
} catch (err) {
  // Roll back modified text files on any failure.
  for (const [filePath, prevContent] of backups.entries()) {
    try {
      fs.writeFileSync(filePath, prevContent);
    } catch {}
  }
  console.error(err.message);
  process.exit(1);
}

console.log(`[patch-ggcoder] ${changed ? `stripped ${SDK_NAME} while preserving @kenkaiiii/ggcoder@${EXPECTED_VERSION}` : `already clean (@kenkaiiii/ggcoder@${EXPECTED_VERSION})`}.`);
