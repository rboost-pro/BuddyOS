# Changelog

All notable changes to BuddyOS are documented in this file.

## [0.1.0] - 2026-12-23

Initial public release of BuddyOS, a local-first Windows desktop AI companion built on the AGPL-3.0 [Roamies](https://github.com/KenKaiii/Roamies) foundation.

### Added
- **Three-Personality Engine**: `FRIDAY`, `JARVIS` (default), and `ULTRON` with lightweight 2D LED-matrix visuals, per-personality accent themes, and compact prompt profiles (≤ 260 tokens) preserving factual and safety invariants.
- **Project-Scoped Workspaces**: Isolated SQLite + FTS5 memory, session history, and working directories per workspace.
- **Local Activation Pipeline**: Offline wake-word detection ("Hey Jarvis") powered by NVIDIA Parakeet TDT 0.6B v3 (int8 ONNX) and local double-clap detection converging on the shared wake handler without sending clap audio to ASR.
- **BuddyOS CLI & Live IPC**: `buddyos status`, `personality`, `workspace`, `doctor`, and `update` commands with Windows PATH integration and named-pipe IPC to the running instance.
- **BuddyOS Doctor**: Built-in diagnostic suite checking configuration, personalities, workspaces, voice/ORT, Windows hands helper, security guards, and system headroom.
- **Windows Desktop Integration**: Tauri 2 shell, NSIS installer, DPAPI secret storage, UI Automation + OCR hands helper, and external speech model storage in `BuddyOS\Data\models`.

### Fixed
- Windows Ask-bar focus handling using `AttachThreadInput`, `BringWindowToTop`, and `SetForegroundWindow`.
- Clean handling of unconfigured updater endpoints instead of misleading errors.
- Stored Parakeet speech model outside the NSIS install directory (`%USERPROFILE%\BuddyOS\Data\models`).
- Unified CLI/IPC `personality` switching through `setLook()` so UI visuals and TTS voice stay synchronized with prompt and settings state.
- Added regression test verifying identical wake-word and double-clap configuration across `JARVIS`, `FRIDAY`, and `ULTRON`.

### Known Limitations
- Windows installer is not code-signed yet (Windows SmartScreen may display a warning on first launch).
- Physical microphone wake-word verification requires a live audio environment; automated tests cover config parity, DSP clap detection, and wake-phrase matching.
- No update server endpoint is configured in `0.1.0`; updates are reported as `unconfigured`.
- `@anthropic-ai/claude-agent-sdk` is proprietary; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) before redistributing binaries.
