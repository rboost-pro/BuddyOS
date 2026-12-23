# BuddyOS v0.3.0 Release Build Report

**Date:** 2026-12-23  
**Platform:** Windows 11 (x64), PowerShell 5.1, Node.js v26.5.0, Rust MSVC toolchain

| Artifact | Size | Status |
| --- | --- | --- |
| `showcase/tauri/sidecar/dist/sidekick.mjs` | `7,630,622` B (`-15.4%` vs `v0.2.0`) | **PASS** (`BUNDLE_SDK_HITS=0`) |
| `buddyos-voice.exe` (`v0.3.0`) | Release optimized (`50.88s`) | **PASS** |
| `buddyos-hands.exe` (`v0.3.0`) | Release optimized (`1m 01s`) | **PASS** |
| `buddyos.exe` (`v0.3.0`) | Release optimized (`7m 58s`, 3 non-blocking warnings) | **PASS** |
| `BuddyOS_0.3.0_x64-setup.exe` | **`51,477,989` B (`49.09 MiB`)** | **PASS** (`NotSigned`) |

- **SHA-256:** `487FDAED515B1F8E2EAC57C851F3AEDF1CE0FFCA34F6D479A3E6A74CFFB08C70`
- **PE VersionInfo:** `ProductName=BuddyOS`, `ProductVersion=0.3.0`, `FileVersion=0.3.0`
- **Remaining compiler warnings (`src-tauri`):** `unused_mut` (`main.rs:1018`), unused `TRAY_ART` (`main.rs:764`), unused `tray_image` (`main.rs:781`).
