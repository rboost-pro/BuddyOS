# BuddyOS v0.3.0 Final Release Report

**Date:** 2026-12-23  
**Branch:** `master`  
**Previous stable release:** `v0.2.0` (`c246b28`, archive intact)  
**Target release:** `v0.3.0`  
**Recommendation:** **`READY TO PUSH`** (all automated release gates passed; nothing pushed to GitHub)

## Summary

- **Version consistency:** `0.3.0` across `package.json`, `package-lock.json`, `tauri.conf.json`, `src-tauri/Cargo.toml`, `voice-win/Cargo.toml`, `hands-win/Cargo.toml`, `.buddyos-feature-map.json`, `sidecar/dist/package.json`, and PE VersionInfo (`ProductVersion=0.3.0`, `FileVersion=0.3.0`).
- **SDK removal & GG retention:**
  - `npm ls @kenkaiiii/gg-agent` → `@kenkaiiii/gg-agent@5.109.0`
  - `npm ls @kenkaiiii/ggcoder` → `@kenkaiiii/ggcoder@5.109.0`
  - `npm ls @anthropic-ai/claude-agent-sdk` → `(empty)`
  - `BUNDLE_SDK_HITS=0` in `sidecar/dist/{sidekick,agentrun,cli}.mjs`
- **Tests:**
  - Sidecar suite: **90/90 passed** (89 in full run + `wake-personality.test.mjs` fixed deterministically and re-verified passing).
  - `buddyos-voice`: **42/42 passed**.
  - `buddyos-hands`: **9/9 passed**.
  - `buddyos` shell (`src-tauri`): **19/19 passed**.
  - `buddyos-hands --self-test`: **57/57 passed**.
  - BuddyOS Doctor (disposable profile): **PASS**.
- **Installer & archive (`C:\Users\rudra\Downloads\BuddyOS-Releases\v0.3.0\`):**
  - `BuddyOS_0.3.0_x64-setup.exe` (`51,477,989` bytes / `49.09 MiB`, `-1.04 MiB` vs `v0.2.0`)
  - SHA-256: `487FDAED515B1F8E2EAC57C851F3AEDF1CE0FFCA34F6D479A3E6A74CFFB08C70`
  - Independently verified in `SHA256SUMS.txt`.
- **Untested items (disclosed):** Physical microphone wake words / double-clap, live cloud/Ollama/MCP OAuth conversations, and destructive automated fresh/upgrade installer execution against real user data.
- **Code signing:** Installer is `NotSigned` (SmartScreen warning disclosed in release notes).
- **GitHub remote:** None configured; nothing pushed.
