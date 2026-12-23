# BuddyOS Agent Runtime Architecture (`feature/remove-claude-agent-sdk`)

BuddyOS preserves **KenKaiii's GG Framework** (`@kenkaiiii/gg-agent`, `gg-ai`, `gg-core`, and `@kenkaiiii/ggcoder`, all `AGPL-3.0-only`) while eliminating **only** the proprietary `@anthropic-ai/claude-agent-sdk` dependency.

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
           ├── @kenkaiiii/ggcoder (5.109.0, AGPL-3.0-only, SDK-stripped)
           │     • ./web — createWebFetchTool (Readability/Markdown/PDF),
           │               createWebSearchTool, runSideWebSearch
           │     • ./mcp — MCPClientManager (McpToolGuard + OAuth)
           │     • postinstall: scripts/patch-ggcoder.mjs strips ONLY
           │       @anthropic-ai/claude-agent-sdk from ggcoder
           │
           └── Model Providers (via @kenkaiiii/gg-ai + gg-core)
                 • Local: Ollama, LM Studio, OpenAI-compatible
                 • Cloud API keys: Anthropic, OpenAI, Gemini, OpenRouter, etc.
```

## Coding Capabilities Used vs Available

- **Currently integrated from `@kenkaiiii/ggcoder`:**
  - `./web`: `web_fetch` (Readability/Markdown/PDF + `guardFetch`), `web_search` (Anthropic API-key side search + keyless engines).
  - `./mcp`: `MCPClientManager` (stdio/HTTP/SSE, `McpToolGuard` description screening, OAuth).
- **Currently implemented by BuddyOS (`tools.mjs`, `hands-win`, `sidekick.mjs`):**
  - File reading/editing, terminal commands (`run_command`), screenshots, UI Automation/OCR, workspace-scoped memory & sessions, permission prompts, and safety guards.
- **Available in `@kenkaiiii/ggcoder` but NOT yet integrated into BuddyOS:**
  - Full GG Coder terminal UI (`./ui`, React/Ink), TypeScript LSP integration, and additional standalone coding-agent workflows.
