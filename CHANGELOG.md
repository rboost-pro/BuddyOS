# Changelog

All notable changes to BuddyOS are documented in this file.

## BuddyOS 0.2.0 - 2026-12-23

### Added
- Lazy tool-schema catalog and batched 16 KB tool-history pruning (`chat.mjs`).
- Safe retired model ID auto-migration across default, `lastModels`, `heavy`, `crew`, and `fallbacks` (`models.mjs`).
- Modular, unit-tested tray menu builder (`traymenu.mjs`) showing active model and non-default workspace.
- Listening & Reply settings UI: **Keep replies up** (`keepReplies`), **Double-clap wake** (`clapWake`), and **Double-clap sensitivity** slider (`clapSensitivity`, live update + reset to `0.50`).
- Architecture feature map (`.buddyos-feature-map.json`) and expanded automated test suites (`voice_test.rs`, `act_test.rs`, `notch-personality.test.mjs`, `chat.test.mjs`, `models.test.mjs`, `traymenu.test.mjs`, `settings-v2.test.mjs`, `efficiency-v2.test.mjs`).

### Improved
- Bounded tool-output history in `sidekick.mjs` `transformContext` (80.6% reduction in synthetic 20-turn tool-heavy test).
- System tray hides `Stop` when idle and avoids duplicate entries.
- Repository hygiene: untracked PowerShell `ModuleAnalysisCache` binary and ignored `.remember/` and `release/`.

### Fixed
- `notch.js` now renders `FRIDAY` and `ULTRON` LED visuals instead of falling back to the legacy blob.

### Compatibility
- Windows 10/11 (x64). Preserves existing settings, workspaces, credentials, and `%USERPROFILE%\BuddyOS\Data\models`.

### Known Limitations
- Physical microphone wake-word and double-clap tests require live hardware acceptance.
- `fishLong*` TTS tiering UI is deferred until backend runtime wiring is complete.
- Windows installer is unsigned (SmartScreen warning on first run).
- `@anthropic-ai/claude-agent-sdk` is proprietary; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## BuddyOS 0.1.0 - 2026-12-23

Initial release of BuddyOS, a local-first Windows desktop AI companion built on the AGPL-3.0 [Roamies](https://github.com/KenKaiii/Roamies) foundation.

### Added
- **Three-Personality Engine**: `FRIDAY`, `JARVIS` (default), and `ULTRON` with lightweight 2D LED-matrix visuals, per-personality accent themes, and compact prompt profiles (≤ 260 tokens).
- **Personality-Specific Wake Words**: `Hey Jarvis`, `Hey Friday`, and `Hey Ultron` with live zero-restart switching.
- **Independent Double-Clap Detection**: local 16 kHz DSP detector sharing the single microphone stream without passing clap audio to ASR.
- **Project-Scoped Workspaces**: isolated SQLite + FTS5 memory, session history, and working directories.
- **BuddyOS CLI, Live IPC & Doctor**: named-pipe control, Windows PATH integration, and automated diagnostics.

### Fixed
- Windows Ask-bar focus handling using `AttachThreadInput`, `BringWindowToTop`, and `SetForegroundWindow`.
- Clean handling of unconfigured updater endpoints.
- Externalized Parakeet speech model storage in `%USERPROFILE%\BuddyOS\Data\models`.
