# BuddyOS Agent Runtime Architecture (`v0.3.0` — SDK-Free)

## Overview

After removing `@anthropic-ai/claude-agent-sdk` and `@kenkaiiii/ggcoder`, BuddyOS runs on a clean, open-source, local-first runtime with **zero proprietary SDK dependencies**.

```text
┌─────────────────────────────────────────────────────────────┐
│                   Tauri 2 Desktop Shell (Rust)              │
│   Overlay / Notch / Panel / Tray / Hotkeys / Ask Bar        │
└──────────┬──────────────────┬──────────────────┬────────────┘
           │ stdio JSON       │ stdio JSON       │ subprocess
           ▼                  ▼                  ▼
┌─────────────────────┐ ┌──────────────┐ ┌────────────────────┐
│  Node.js Sidecar    │ │ buddyos-voice│ │  buddyos-hands     │
│  (sidekick.mjs)     │ │ (voice-win)  │ │  (hands-win)       │
│  • Personalities    │ │ • 16kHz mic  │ │ • UIA / OCR        │
│  • Workspaces (FTS) │ │ • Wake word  │ │ • Click / type     │
│  • CLI & IPC pipe   │ │ • Double-clap│ │ • Safety guards    │
│  • Doctor & skills  │ │ • Parakeet   │ │                    │
└──────────┬──────────┘ └──────────────┘ └────────────────────┘
           │
           ├── @kenkaiiii/gg-agent (5.109.0, AGPL-3.0-only)
           │     • Agent class & multi-turn loop
           │     • Streaming events (AgentStream)
           │     • Tool call dispatch & cancellation (AbortSignal)
           │     • Delegates API calls to @kenkaiiii/gg-ai
           │
           ├── BuddyOS-native modules
           │     • chat.mjs       (batched history pruning & lazy tool catalog)
           │     • web.mjs        (web_fetch + web_search, guardUrl on every hop)
           │     • mcp-client.mjs (@modelcontextprotocol/client 2.4.0, Apache-2.0)
           │     • models.mjs     (retired model ID migration)
           │     • safety.mjs     (URL/command/file/MCP approval guards)
           │
           └── Model Providers (via @kenkaiiii/gg-ai + gg-core)
                 • Local: Ollama, LM Studio, OpenAI-compatible
                 • Cloud API keys: Anthropic, OpenAI, Gemini, OpenRouter, etc.
```

## What `@kenkaiiii/gg-agent` (`5.109.0`) Actually Does

Verified directly from `node_modules/@kenkaiiii/gg-agent/package.json` and BuddyOS callers:
- **Dependencies:** only `zod` and `@kenkaiiii/gg-ai` (no Claude Agent SDK, no `ggcoder`, no Claude-specific OAuth).
- **License:** `AGPL-3.0-only`.
- **Used in:** `sidekick.mjs` (main chat agent), `brain.mjs` (one-shot summary/memory/skill passes), and `agentrun.mjs` (background task runner).
- **Responsibilities:** manages the multi-turn model ↔ tool loop, emits `AgentStream` events, honors `AbortSignal` cancellation, runs `transformContext` hooks (where BuddyOS plugs in `chat.mjs` pruning and workspace live context), and calls model providers via `@kenkaiiii/gg-ai`.
- **What BuddyOS implements itself:** personalities (`personalities.mjs`), wake words & double-clap (`voice-win`), SQLite+FTS5 workspaces (`workspaces.mjs`), web tools (`web.mjs`), MCP wrapper (`mcp-client.mjs`), safety/approval checks (`safety.mjs`), UI/tray/notch, CLI/IPC, and Doctor.
- **Does `gg-agent` depend on Claude-specific APIs?** No — it is provider-agnostic and works identically with Ollama, LM Studio, Gemini, OpenAI, OpenRouter, and Anthropic API keys.
- **Is `@kenkaiiii/ggcoder` retained?** No — completely removed in `v0.3.0`.
