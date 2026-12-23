<p align="center">
  <img src="showcase/tauri/src-tauri/icons/128x128@2x.png" width="128" alt="BuddyOS icon">
</p>

<h1 align="center">BuddyOS</h1>

<p align="center">
  <strong>A local-first desktop AI companion with three personalities, project-scoped workspaces, and offline voice activation.</strong>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-AGPL--3.0-blue.svg?style=for-the-badge" alt="AGPL-3.0 License"></a>
  <img src="https://img.shields.io/badge/Platform-Windows%2010%2F11-0078D4?style=for-the-badge&logo=windows&logoColor=white" alt="Windows 10/11">
  <img src="https://img.shields.io/badge/Version-0.1.0-78ffe2?style=for-the-badge" alt="Version 0.1.0">
</p>

BuddyOS is a desktop AI companion built with Tauri 2 and a local Node.js sidecar. It lives in your system tray, responds to typed shortcuts, offline wake words (**"Hey Jarvis"**), or a **double-clap**, keeps memory isolated per project workspace, and integrates with your preferred local or cloud AI models.

## Screenshots

<p align="center">
  <img src="docs/art/hero.gif" alt="BuddyOS desktop companion animation preview">
</p>

> Additional verified desktop screenshots will be linked here as release assets are published.

## Features

- **Three distinct personalities** — switch between `FRIDAY`, `JARVIS` (default), and `ULTRON` with matching 2D LED-matrix visuals, accent themes, and concise behavioural prompt profiles.
- **Project-scoped workspaces** — separate SQLite + FTS5 memory, session history, and working directories for each project.
- **Local voice activation** — offline personality-specific wake words (**"Hey Jarvis"**, **"Hey Friday"**, **"Hey Ultron"**) via NVIDIA Parakeet TDT 0.6B v3 (int8 ONNX) and independent local double-clap detection on the same single microphone stream (clap audio is never sent to ASR).
- **Ask bar & desktop overlay** — press `Ctrl+Shift` to open the quick Ask bar, or `Ctrl+Shift+S` to summon/dismiss the companion.
- **BuddyOS CLI & live IPC** — inspect status, switch personalities or workspaces, and run diagnostics from the terminal.
- **BuddyOS Doctor** — automated diagnostics covering config, personalities, workspaces, voice/ONNX Runtime, Windows UI Automation/OCR helper, and safety guards.
- **Local-first storage** — settings, memory, sessions, logs, and the downloaded Parakeet model live under `%USERPROFILE%\BuddyOS\Data`.
- **Safe by default** — credentials are stored in Windows DPAPI / `~/.gg/auth.json` (never in `settings.json`); destructive actions and secret reads are guarded.

## Personalities

| Personality | Visual | Style | Default Role |
| ----------- | ------ | ----- | ------------ |
| **FRIDAY** | Composed concentric LED wave-rings | Calm, observant, efficient, direct | Everyday assistant |
| **JARVIS** | Glowing LED sphere | Refined, articulate, analytical, composed | Default personality |
| **ULTRON** | Sharp faceted hexagonal LED core | Assertive, strategic, incisive | Provocative sparring partner |

All three personalities share the same factual/safety invariants, tool execution guarantees, wake-word pipeline, and double-clap activation.

## Local-First Architecture

```text
Tauri 2 Shell (Rust)
├── System tray, global hotkeys, overlay & Ask-bar window management
├── buddyos-voice.exe (Rust + cpal + ONNX Runtime / Parakeet TDT 0.6B v3)
│   ├── Single shared 16 kHz microphone stream
│   ├── Local wake-word matcher ("Hey Jarvis" / custom name)
│   └── Local double-clap detector (never passes clap audio to ASR)
├── buddyos-hands.exe (Rust + Windows UI Automation + OCR)
└── Node.js Sidecar (sidekick.mjs)
    ├── Personality engine (personalities.mjs, ≤ 260 tokens/profile)
    ├── Project-scoped workspaces (SQLite + FTS5)
    ├── Named-pipe IPC server for BuddyOS CLI
    └── Doctor diagnostics & provider routing (local Ollama/LM Studio or cloud)
```

## Workspace System

Each workspace isolates its own:
- SQLite + FTS5 memory store
- Conversation/session logs
- Default working directory

Manage workspaces with the CLI or the panel:

```powershell
buddyos workspace list
buddyos workspace create my-project --dir C:\path\to\project
buddyos workspace switch my-project
buddyos workspace info my-project
```

## Voice Activation

On Windows, voice runs offline using **NVIDIA Parakeet TDT 0.6B v3 (int8 ONNX)** stored outside the install directory at:

```text
%USERPROFILE%\BuddyOS\Data\models\parakeet-tdt-0.6b-v3-int8
```

- **Wake word**: Follows the active personality automatically — **"Hey Jarvis"** (`JARVIS`), **"Hey Friday"** (`FRIDAY`), or **"Hey Ultron"** (`ULTRON`). Switching personality updates the running voice helper without restarting or duplicating the microphone stream.
- **Double-clap**: Two sharp claps 150–700 ms apart trigger the same shared wake handler independently of the active personality or wake-word toggle. Clap audio is discarded before ASR.
- **Push-to-talk**: Hold `Ctrl+Alt` (configurable) to speak, release to send.

## CLI

```powershell
buddyos status                         # Runtime, voice, personality, and workspace status
buddyos personality                    # Show active personality
buddyos personality friday             # Switch to FRIDAY (or jarvis / ultron)
buddyos workspace list                 # List workspaces
buddyos doctor --json                  # Run diagnostic checks
```

## Doctor & Diagnostics

BuddyOS includes a self-contained diagnostic tool checking config validity, personality token budgets, workspace isolation, voice/ORT readiness, Windows hands helper self-tests, security guards, bundled runtimes, and system headroom:

```powershell
node showcase/tauri/sidecar/cli.mjs doctor --json
```

## System Requirements

- **OS**: Windows 10 or Windows 11 (x64)
- **Disk**: ~150 MB for the app + ~670 MB for the optional offline Parakeet speech model
- **Memory**: 4 GB minimum (8 GB+ recommended when running local vision models)
- **Local AI (optional)**: Ollama, LM Studio, or any OpenAI-compatible server with vision + tool calling

## Installation

1. Download `BuddyOS_0.1.0_x64-setup.exe` from the release assets.
2. Verify its SHA-256 checksum (published with the release).
3. Run the installer. Because the installer is not code-signed yet, Windows SmartScreen may show a warning on first run (**More info → Run anyway**).
4. Launch BuddyOS from the Start menu or system tray and complete onboarding.

To uninstall, use **Settings → Apps → BuddyOS**. Your user data under `%USERPROFILE%\BuddyOS\Data` is preserved unless you delete it manually.

## Development Setup

Prerequisites: Rust (MSVC toolchain), Node.js 22+, and Tauri 2 Windows prerequisites.

```powershell
cd showcase/tauri/sidecar
npm ci
```

Build the Windows desktop shell and helpers using Git Bash (see `showcase/tauri/build.sh`):

```bash
cd showcase/tauri
./build.sh dev    # debug build
./build.sh        # release bundle and NSIS installer
```

## Testing

```powershell
# Sidecar tests (84 files)
Get-ChildItem showcase/tauri/sidecar/test/*.test.mjs | ForEach-Object { node $_.FullName }

# Rust shell tests
cargo test --manifest-path showcase/tauri/src-tauri/Cargo.toml --bin buddyos

# Voice helper tests
cargo test --manifest-path showcase/tauri/src-tauri/voice-win/Cargo.toml --bin buddyos-voice

# Hands helper tests & self-test
cargo test --manifest-path showcase/tauri/src-tauri/hands-win/Cargo.toml --bin buddyos-hands
.\showcase\tauri\src-tauri\binaries\buddyos-hands-x86_64-pc-windows-msvc.exe --self-test
```

## Known Limitations

- The Windows installer is currently unsigned (SmartScreen prompt on first run).
- No auto-update server endpoint is configured in `0.1.0`; update checks cleanly report `unconfigured`.
- Voice activation requires Voice Control and the offline Parakeet speech model to be present.
- In `notch.js`, the compact notch lens currently renders the legacy blob fallback for `FRIDAY` and `ULTRON` (the main companion overlay and panel render their LED visuals correctly).
- `@anthropic-ai/claude-agent-sdk` is proprietary; review [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) before redistributing compiled binaries.

## License

BuddyOS is licensed under the [GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for complete dependency licensing and provenance details.

## Acknowledgements

BuddyOS acknowledges the [Roamies](https://github.com/KenKaiii/Roamies) project (originally authored by Ken Kai) and its contributors, whose work provided an important foundation for its development.

The original project's ideas, interface direction, and existing implementation influenced the evolution of BuddyOS. Its visual experience and frontend direction were particularly important references during the transformation.

BuddyOS builds upon and adapts this foundation with its own identity, three-personality system, project-scoped workspaces, local activation pipeline, command-line interface, and Windows desktop integration.

We recognise the work of the original Roamies developers and contributors. Their contribution deserves proper acknowledgement.
