# BuddyOS Claude Agent SDK Removal Report (`feature/remove-claude-agent-sdk`)

**Date:** 2026-12-23  
**Base release preserved:** `v0.2.0` (`master` @ `c246b28`) — **untouched**  
**Branch:** `feature/remove-claude-agent-sdk`

## Dependencies Removed

- **Direct:** `@anthropic-ai/claude-agent-sdk@0.3.321` (proprietary)
- **Transitive enabler:** `@kenkaiiii/ggcoder@5.109.0` (which pinned `@anthropic-ai/claude-agent-sdk@0.3.321` and pulled in React/Ink/Sharp/TypeScript/sandbox-runtime)
- **Added direct open-source dependency:** `@modelcontextprotocol/client@2.4.0` (`Apache-2.0`)
- **Net package count change:** `removed 168 packages` from `node_modules`
- **Verification:** `npm ls @anthropic-ai/claude-agent-sdk` → `(empty)`; `npm ls @kenkaiiii/ggcoder` → `(empty)`; `BUNDLE SDK HITS = 0` in `sidecar/dist/{sidekick,agentrun,cli}.mjs`.

## Files Changed

- **Added:**
  - `showcase/tauri/sidecar/web.mjs` (BuddyOS-native `web_fetch` + `web_search` + Anthropic API-key `runSideWebSearch`)
  - `showcase/tauri/sidecar/mcp-client.mjs` (Apache-2.0 wrapper around `@modelcontextprotocol/client`)
  - `showcase/tauri/sidecar/test/sdk-free.test.mjs`
  - `docs/AGENT_RUNTIME_ARCHITECTURE.md`
  - `docs/CLAUDE_SDK_REMOVAL_REPORT.md`
- **Modified:**
  - `showcase/tauri/sidecar/package.json` & `package-lock.json`
  - `showcase/tauri/sidecar/sidekick.mjs`
  - `showcase/tauri/sidecar/brain.mjs`
  - `showcase/tauri/sidecar/agentrun.mjs`
  - `showcase/tauri/sidecar/tools.mjs`
  - `showcase/tauri/sidecar/mcp.mjs`
  - `showcase/tauri/sidecar/test/run.mjs`
  - `THIRD_PARTY_NOTICES.md`
- **Deleted:**
  - `showcase/tauri/sidecar/claudecode.mjs`
  - `showcase/tauri/sidecar/test/claudecode.test.mjs`

## Functionality Preserved vs Intentionally Removed

- **Preserved (100%):**
  - `gg-agent` (`5.109.0`, `AGPL-3.0-only`) multi-turn streaming, tool calling, cancellation, and background agents.
  - **Anthropic API-key authentication**, Ollama, LM Studio, OpenAI, Gemini, OpenRouter, and all model routing.
  - `web_fetch` (with `guardUrl` SSRF/safety checks on every redirect hop) and `web_search` (Anthropic API-key server search or keyless DuckDuckGo fallback).
  - MCP connections via `@modelcontextprotocol/client` (`Apache-2.0`).
  - `FRIDAY`, `JARVIS`, `ULTRON`, personality-specific wake phrases, independent double-clap, SQLite+FTS5 workspaces, computer-use/`hands-win`, CLI, IPC, Doctor, overlay, notch, tray, and panel.
- **Intentionally removed:**
  - Optional **"Sign in with Claude" (Claude Code OAuth subscription)** subprocess route (`claudecode.mjs`).
  - Interactive OAuth browser flow inside `mcp-client.mjs` (use bearer-token header keys instead).

## Measured Size Comparison

- `showcase/tauri/sidecar/dist/sidekick.mjs`: **`9,019,248` bytes → `6,299,143` bytes** (**`-2.59 MiB` / `-30.2%`**)
- `node_modules/@anthropic-ai/claude-agent-sdk` removed: **`5,182,471` bytes** (plus transitive dependencies, `168` total packages removed)
