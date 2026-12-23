# BuddyOS v0.2.0 Release Notes

**Release date:** 2026-12-23  
**Base:** BuddyOS `v0.1.0` (`8a1763c`)

## Highlights

- **FRIDAY & ULTRON notch visuals fixed** (`notch.js`): both personalities now render their dedicated 2D LED-matrix visuals inside the compact notch capsule instead of falling back to the legacy blob.
- **Chat context efficiency** (`chat.mjs`): introduces batched 16 KB tool-history pruning (`chatHistory`, integrated into `sidekick.mjs` `transformContext`) and a lazy tool-schema catalog (`createToolCatalog` / `LOAD_TOOLS`). Loading a schema never bypasses tool permission checks.
- **Retired model ID auto-migration** (`models.mjs`): safely migrates retired provider model identifiers across default, `lastModels`, `heavy`, `crew`, and `fallbacks` without changing providers.
- **Improved system tray** (`traymenu.mjs`): hides `Stop` when idle, displays active model & non-default workspace in the status line, and avoids duplicate entries.
- **Completed Listening & Reply settings UI** (`panel.js`): added **Keep replies up** toggle (`keepReplies`), **Double-clap wake** toggle (`clapWake`), and **Double-clap sensitivity** slider (`clapSensitivity`, `0.10–0.95`, live update + Reset to `0.50`).
- **Expanded automated coverage**: `voice_test.rs` (+5 tests), `act_test.rs` (+8 tests), `notch-personality.test.mjs`, `chat.test.mjs`, `models.test.mjs`, `traymenu.test.mjs`, `settings-v2.test.mjs`, and `efficiency-v2.test.mjs`.
- **Repository hygiene**: untracked generated PowerShell `ModuleAnalysisCache`, ignored `.remember/` and `release/`, added `.buddyos-feature-map.json`.

## Preserved from v0.1.0

- Three personalities (`FRIDAY`, `JARVIS`, `ULTRON`) with personality-specific wake words (`Hey Friday`, `Hey Jarvis`, `Hey Ultron`) and live zero-restart switching.
- Independent local double-clap activation on the single shared 16 kHz microphone stream (zero clap audio sent to Parakeet ASR).
- Project-scoped SQLite + FTS5 workspaces, CLI + named-pipe live IPC, BuddyOS Doctor, and externalized Parakeet model storage in `%USERPROFILE%\BuddyOS\Data\models`.

## Upgrade & Compatibility

- Windows 10/11 (x64). Existing settings, workspaces, credentials, and the downloaded Parakeet model under `%USERPROFILE%\BuddyOS\Data` are preserved.
- Installer is not code-signed yet; Windows SmartScreen may show a warning on first run.
- No update server endpoint is configured; update checks cleanly report `unconfigured`.

## Known Limitations

- Physical microphone wake-word and acoustic double-clap acceptance tests must be verified on live hardware before final sign-off.
- `fishLong*` (`Reminders and agent reports`) TTS tiering UI is deferred until backend runtime wiring is added (see `docs/FUTURE_ROADMAP.md`).
- `@anthropic-ai/claude-agent-sdk` is proprietary; see `THIRD_PARTY_NOTICES.md` before redistributing binaries.
