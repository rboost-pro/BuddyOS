<p align="center">
  <img src="showcase/tauri/src-tauri/icons/128x128@2x.png" width="128" alt="BuddyOS icon">
</p>

<h1 align="center">BuddyOS</h1>

<p align="center">
  <strong>Your personal AI assistant. Your system. Your control.</strong>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-AGPL--3.0-6d5dfc.svg?style=for-the-badge" alt="AGPL-3.0 License"></a>
  <img src="https://img.shields.io/badge/Platform-Windows%2010%2F11-0078D4?style=for-the-badge&logo=windows&logoColor=white" alt="Windows 10/11">
  <img src="https://img.shields.io/badge/Version-0.3.0-3b82f6?style=for-the-badge" alt="Version 0.3.0">
</p>

BuddyOS is a local-first desktop AI companion built with **Tauri 2** and a lightweight **Node.js sidecar**. It lives in your system tray, responds to typed shortcuts, offline personality-specific wake words (**"Hey Jarvis"**, **"Hey Friday"**, **"Hey Ultron"**), or an independent **double-clap**, keeps memory isolated per project workspace, and works with both local models (Ollama / LM Studio) and cloud API keys.

## Features

- **Three distinct personalities** — switch live between `JARVIS` (default), `FRIDAY`, and `ULTRON` with matching 2D LED-matrix visuals, themes, and concise behavioural prompt profiles (≤ 260 tokens each).
- **Personality-specific wake words** — offline **"Hey Jarvis"**, **"Hey Friday"**, and **"Hey Ultron"** powered by NVIDIA Parakeet TDT 0.6B v3 (int8 ONNX). Switching personality updates the running voice helper without restarting or duplicating the microphone stream.
- **Independent double-clap activation** — local 16 kHz DSP detector sharing the single microphone stream; works even when the spoken wake word is turned off and never sends clap audio to ASR.
- **Project-scoped workspaces** — isolated SQLite + FTS5 memory, session history, and working directories per project.
- **SDK-free GG runtime** — retains KenKaiii's `@kenkaiiii/gg-agent@5.109.0` and `@kenkaiiii/ggcoder@5.109.0` (`./web` & `./mcp`) while stripping the proprietary `@anthropic-ai/claude-agent-sdk`.
- **Chat context efficiency** — batched 16 KB tool-history pruning and lazy tool-schema catalog (`chat.mjs`).
- **BuddyOS CLI & live IPC** — `status`, `personality`, `workspace`, and `doctor` commands via Windows named pipe.
- **BuddyOS Doctor** — automated diagnostics covering config, personalities, workspaces, voice/ORT, Windows UIA/OCR hands helper, safety guards, and system headroom.
- **Safe by default** — credentials stay in Windows DPAPI / `~/.gg/auth.json`; destructive actions and secret reads are guarded.

## Personalities

| Personality | Wake Phrase | Visual | Style | Default Role |
| ----------- | ----------- | ------ | ----- | ------------ |
| **JARVIS** | `"Hey Jarvis"` | Glowing LED sphere | Refined, articulate, analytical, courteous | Default personality |
| **FRIDAY** | `"Hey Friday"` | Concentric LED wave-rings | Calm, observant, efficient, subtly humorous | Everyday assistant |
| **ULTRON** | `"Hey Ultron"` | Faceted hexagonal LED core | Assertive, strategic, confident, sardonic | Sparring partner |

## Local-First Architecture

```text
Tauri 2 Shell (Rust)
├── System tray, global hotkeys, overlay, notch & Ask-bar window management
├── buddyos-voice.exe (Rust + cpal + ONNX Runtime / Parakeet TDT 0.6B v3)
│   ├── Single shared 16 kHz microphone stream
│   ├── Live personality-specific wake matcher (Jarvis / Friday / Ultron)
│   └── Independent double-clap detector (clap audio never sent to ASR)
├── buddyos-hands.exe (Rust + Windows UI Automation + OCR)
└── Node.js Sidecar (sidekick.mjs)
    ├── @kenkaiiii/gg-agent 5.109.0 (multi-turn loop, streaming, cancellation)
    ├── @kenkaiiii/ggcoder 5.109.0 (./web & ./mcp, Claude SDK stripped at postinstall)
    ├── Personality engine, SQLite+FTS5 workspaces, chat pruning, retired-model migration
    └── Named-pipe IPC server, CLI & Doctor diagnostics
```

## Platform Support

| Platform | Status | Notes |
| --- | --- | --- |
| **Windows 10/11 (x64)** | **Supported & built** | NSIS installers available for `v0.1.0`, `v0.2.0`, `v0.3.0` (unsigned; SmartScreen may prompt) |
| **Linux (x86_64)** | **CI workflow prepared** | Native `ubuntu-24.04` AppImage/`.deb` build pipeline configured in `.github/workflows/cross-platform-release.yml` (not yet verified on live hardware) |
| **macOS (aarch64 / x86_64)** | **CI workflow prepared** | Native `macos-latest` DMG build pipeline configured in `.github/workflows/cross-platform-release.yml` (unsigned unless Apple signing secrets are configured; not yet verified on live hardware) |

## Official Website

An atmospheric, zero-dependency interactive 3D product website lives in [`website/`](website/) and deploys via [`.github/workflows/pages.yml`](.github/workflows/pages.yml) once GitHub Pages is enabled (**Settings → Pages → Source: GitHub Actions**).

<p align="center">
  <img src="docs/website-screenshots/desktop-hero-jarvis.png" width="49%" alt="BuddyOS website — JARVIS core">
  <img src="docs/website-screenshots/desktop-hero-ultron.png" width="49%" alt="BuddyOS website — ULTRON core">
</p>

## Release History

| Release | Target Commit | Windows x64 (NSIS) SHA-256 | Linux / macOS |
| --- | --- | --- | --- |
| **`v0.3.0`** (Latest) | `80c0be4` | `487FDAED515B1F8E2EAC57C851F3AEDF1CE0FFCA34F6D479A3E6A74CFFB08C70` | Pending CI runner |
| **`v0.2.0`** | `c246b28` | `E6E54E2D9C5A2E01BDF3D4DB1AAF026F4D79A41C2C4FC6FDBA974D1FF9811A79` | Pending CI runner |
| **`v0.1.0`** | `8a1763c` | `301A2B189BCBF1D533FEA3832AF1A1CD54F6C467653355AE4535A622763D3EE8` | Pending CI runner |

## Suggested Repository About & Topics

- **Description:** `BuddyOS is a local-first AI desktop assistant featuring three distinct personalities, offline voice activation, project-scoped workspaces, and a lightweight desktop experience.`
- **Topics:** `ai-assistant`, `desktop-assistant`, `local-first`, `offline-voice`, `tauri`, `rust`, `nodejs`, `voice-assistant`, `productivity`, `open-source`

## Installation (Windows)

1. Download `BuddyOS_0.3.0_x64-setup.exe` from [GitHub Releases](https://github.com/rboost-pro/BuddyOS/releases).
2. Verify its SHA-256 checksum against `SHA256SUMS.txt` (`487FDAED515B1F8E2EAC57C851F3AEDF1CE0FFCA34F6D479A3E6A74CFFB08C70` for `v0.3.0`).
3. Run the installer (if Windows SmartScreen prompts because the build is unsigned, choose **More info → Run anyway**).
4. Launch BuddyOS from the Start menu or system tray. Existing data under `%USERPROFILE%\BuddyOS\Data` (settings, workspaces, sessions, and Parakeet model) is preserved across upgrades.

## Development & Testing

```powershell
cd showcase/tauri/sidecar
npm ci            # runs scripts/patch-ggcoder.mjs automatically
```

```powershell
# Sidecar tests (90 files)
Get-ChildItem showcase/tauri/sidecar/test/*.test.mjs | ForEach-Object { node $_.FullName }

# Rust shell, voice & hands tests
cargo test --manifest-path showcase/tauri/src-tauri/Cargo.toml --bin buddyos
cargo test --manifest-path showcase/tauri/src-tauri/voice-win/Cargo.toml --bin buddyos-voice
cargo test --manifest-path showcase/tauri/src-tauri/hands-win/Cargo.toml --bin buddyos-hands
.\showcase\tauri\src-tauri\binaries\buddyos-hands-x86_64-pc-windows-msvc.exe --self-test

# BuddyOS Doctor
node showcase/tauri/sidecar/cli.mjs doctor --json
```

## Security, Privacy & Known Limitations

- Local-first storage: settings, memory, sessions, logs, and the optional ~670 MB Parakeet speech model live under `%USERPROFILE%\BuddyOS\Data`.
- No secrets or credentials are stored in `settings.json`; credentials use Windows DPAPI / `~/.gg/auth.json`.
- The Windows installer is currently unsigned (SmartScreen warning on first run).
- No auto-update server endpoint is configured in `0.3.0`; update checks cleanly report `unconfigured`.

## License & Acknowledgements

BuddyOS is licensed under the [GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for complete dependency licensing and provenance details.

BuddyOS acknowledges the [Roamies](https://github.com/KenKaiii/Roamies) project and **KenKaiii** (author of Roamies and the [GG Framework](https://github.com/KenKaiii/gg-framework) — `@kenkaiiii/gg-agent`, `gg-ai`, `gg-core`, and `ggcoder`), whose work provided an important foundation for BuddyOS. All required AGPL-3.0 copyright notices, provenance records, and third-party attributions are preserved.
