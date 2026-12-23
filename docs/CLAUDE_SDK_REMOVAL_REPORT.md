# BuddyOS Claude Agent SDK Removal Report (`feature/remove-claude-agent-sdk`)

**Date:** 2026-12-23  
**Base release preserved:** `v0.2.0` (`master` @ `c246b28`) — **untouched**  
**Branch:** `feature/remove-claude-agent-sdk`

## Goal

Eliminate **only** the proprietary `@anthropic-ai/claude-agent-sdk` dependency while **preserving both** of KenKaiii's packages:
- `@kenkaiiii/gg-agent@5.109.0` (`AGPL-3.0-only`)
- `@kenkaiiii/ggcoder@5.109.0` (`AGPL-3.0-only`)

## Why a Postinstall Patch Was Used

Both `@kenkaiiii/ggcoder@5.109.0` and the latest upstream `@kenkaiiii/ggcoder@8.7.1` (via `@kenkaiiii/gg-engine@8.7.1`) still list `@anthropic-ai/claude-agent-sdk` in `dependencies`. However, inside `ggcoder@5.109.0`, **only two optional files** import it:
- `dist/core/claude-code/complete.js`
- `dist/core/claude-code/live-session.js`

Neither `./web` nor `./mcp` imports `@anthropic-ai/claude-agent-sdk`.

Therefore, `showcase/tauri/sidecar/scripts/patch-ggcoder.mjs` (invoked automatically via `"postinstall"`):
1. Removes `@anthropic-ai/claude-agent-sdk` from the installed `node_modules/@kenkaiiii/ggcoder/package.json`.
2. Replaces the two optional Claude Code files with stubs that throw an informative error if ever invoked.
3. Removes `node_modules/@anthropic-ai/claude-agent-sdk` (and any `claude-agent-sdk-*` platform packages).

Original `LICENSE` (`AGPL-3.0-only`), KenKaiii attribution, and all other `ggcoder` modules remain completely intact.

## Changes vs `v0.2.0`

- **Removed:** `showcase/tauri/sidecar/claudecode.mjs`, `showcase/tauri/sidecar/test/claudecode.test.mjs`, direct `@anthropic-ai/claude-agent-sdk` dependency, and Claude Code OAuth subscription path.
- **Added:** `showcase/tauri/sidecar/scripts/patch-ggcoder.mjs`, `showcase/tauri/sidecar/test/sdk-free.test.mjs`, `docs/AGENT_RUNTIME_ARCHITECTURE.md`, `docs/CLAUDE_SDK_REMOVAL_REPORT.md`.
- **Retained:** `@kenkaiiii/gg-agent@5.109.0`, `@kenkaiiii/gg-ai@5.109.0`, `@kenkaiiii/gg-core@5.109.0`, `@kenkaiiii/ggcoder@5.109.0` (`./web` and `./mcp`), **Anthropic API-key authentication**, Ollama, LM Studio, OpenAI, Gemini, OpenRouter, all personalities/wake words/double-clap, workspaces, computer-use, CLI, IPC, and Doctor.
