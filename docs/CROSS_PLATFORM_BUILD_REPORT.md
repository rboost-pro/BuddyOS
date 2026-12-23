# BuddyOS Cross-Platform Build Report

**Date:** 2026-12-24  
**Host environment:** Windows 11 (x64)

## Release Archive Organisation

`C:\Users\rudra\Downloads\BuddyOS-Releases\` is organized into:

- `v0.1.0/{Windows,Linux,macOS}/`
- `v0.2.0/{Windows,Linux,macOS}/`
- `v0.3.0/{Windows,Linux,macOS}/`

## Build Matrix Status

| Version | Source Tag | Windows x64 (NSIS) | Linux x86_64 (AppImage / `.deb`) | macOS aarch64 / x86_64 (DMG) |
| --- | --- | --- | --- | --- |
| **`v0.1.0`** | `8a1763c` | **Built & verified** (`301A2B189BCBF1D533FEA3832AF1A1CD54F6C467653355AE4535A622763D3EE8`) | **Pending CI runner** (`cross-platform-release.yml`) | **Pending CI runner** (`cross-platform-release.yml`) |
| **`v0.2.0`** | `c246b28` | **Built & verified** (`E6E54E2D9C5A2E01BDF3D4DB1AAF026F4D79A41C2C4FC6FDBA974D1FF9811A79`) | **Pending CI runner** (`cross-platform-release.yml`) | **Pending CI runner** (`cross-platform-release.yml`) |
| **`v0.3.0`** | `80c0be4` | **Built & verified** (`487FDAED515B1F8E2EAC57C851F3AEDF1CE0FFCA34F6D479A3E6A74CFFB08C70`) | **Pending CI runner** (`cross-platform-release.yml`) | **Pending CI runner** (`cross-platform-release.yml`) |

## Honest Platform & Compatibility Note

Native Linux and macOS installers **cannot** be compiled on this Windows host. `.github/workflows/cross-platform-release.yml` is configured to check out each exact historical tag (`v0.1.0`, `v0.2.0`, `v0.3.0`) on native `ubuntu-24.04` and `macos-latest` runners via **Actions → Cross-Platform Release Builds → Run workflow**.

> **Verified historical-tag build blocker (Linux):** In all three published tags (`v0.1.0`, `v0.2.0`, `v0.3.0`), `showcase/tauri/src-tauri/Cargo.toml` defines `[[bin]] name = "buddyos-overlay"` with `required-features = ["linux-overlay"]`, while `showcase/tauri/build.sh` (lines 58 & 61) invokes `cargo build --release --locked --bin buddyos-overlay` **without** `--features linux-overlay`. As a result, unmodified historical-tag Linux builds will fail at that step until fixed in a future release or patched ephemerally inside CI. Published tags are **not** modified.

- Unsigned macOS builds use ad-hoc signing (`APPLE_SIGNING_IDENTITY: '-'`) and will trigger Gatekeeper until Apple Developer ID secrets are configured.
- `macos-latest` (Apple Silicon) cross-compiling `x86_64-apple-darwin` has not yet been executed on a live runner.
- Empty `Linux/` and `macOS/` directories under `C:\Users\rudra\Downloads\BuddyOS-Releases\` do **not** contain installers yet.
