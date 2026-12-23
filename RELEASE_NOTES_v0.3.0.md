# BuddyOS v0.3.0 Release Notes

**Release date:** 2026-12-23  
**Platform:** Windows 10/11 (x64)  
**License:** AGPL-3.0  
**Installer:** `BuddyOS_0.3.0_x64-setup.exe` (`51,477,989` bytes / `49.09 MiB`)  
**SHA-256:** `487FDAED515B1F8E2EAC57C851F3AEDF1CE0FFCA34F6D479A3E6A74CFFB08C70`

## Highlights

- **Claude Agent SDK completely removed** (`@anthropic-ai/claude-agent-sdk` absent from `npm ls` and `0` hits in production bundles).
- **Both KenKaiii GG packages preserved** (`@kenkaiiii/gg-agent@5.109.0` and `@kenkaiiii/ggcoder@5.109.0`, `AGPL-3.0-only`) via the hardened postinstall patch `showcase/tauri/sidecar/scripts/patch-ggcoder.mjs`.
- **Smaller footprint:** `sidekick.mjs` shrunk by `15.4%` (`9.02 MB → 7.63 MB`); NSIS installer shrunk by `1.04 MiB` (`50.14 MiB → 49.09 MiB`).
- **All core BuddyOS capabilities retained:** `FRIDAY`/`JARVIS`/`ULTRON`, personality-specific wake words (`Hey Friday`, `Hey Jarvis`, `Hey Ultron`), independent double-clap, SQLite+FTS5 workspaces, Anthropic API-key models, Ollama, LM Studio, OpenAI, Gemini, OpenRouter, MCP (`ggcoder/mcp`), web tools (`ggcoder/web`), computer-use (`hands-win`), CLI, IPC, Doctor, tray, notch, and panel settings.

## Upgrade from v0.2.0

1. Quit any running BuddyOS instance.
2. Run `BuddyOS_0.3.0_x64-setup.exe`.
3. Existing `%USERPROFILE%\BuddyOS\Data` (settings, workspaces, sessions, and Parakeet model) is preserved.

## Known Limitations & Untested Items

- Installer is currently **unsigned** (Windows SmartScreen warning on first run).
- Updater is intentionally **unconfigured** (`endpoints: []`, `pubkey: ""`).
- Live cloud-provider/Ollama chats, live MCP OAuth, physical microphone/double-clap checks, and destructive fresh/upgrade installer runs were not executed in this automated release session.
