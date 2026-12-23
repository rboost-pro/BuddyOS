# BuddyOS v0.2.0 Test Report

**Date:** 2026-12-23  
**OS / Shell:** Windows 11 (x64), PowerShell 5.1, Node.js v26.5.0, Rust MSVC toolchain  
**Hardware:** Primary target laptop (8 GB RAM class; exact CPU model reported at manual acceptance)

## Automated Test Results

| Suite | Command | Passed | Failed | Skipped | Status |
| --- | --- | ---: | ---: | ---: | --- |
| Sidecar tests (all 90 files) | `Get-ChildItem showcase/tauri/sidecar/test/*.test.mjs \| ForEach-Object { node $_.FullName }` | **90** | **0** | 0 | **PASS** |
| Voice helper (`voice-win`) | `cargo test --bin buddyos-voice` | **42** | **0** | 0 | **PASS** |
| Hands helper (`hands-win`) | `cargo test --bin buddyos-hands` | **9** | **0** | 0 | **PASS** |
| Tauri shell (`src-tauri`) | `cargo test --bin buddyos` | **19** | **0** | 0 | **PASS** |
| Hands self-test | `buddyos-hands --self-test` | **57** | **0** | 0 | **PASS** |
| BuddyOS Doctor (disposable profile) | `node showcase/tauri/sidecar/cli.mjs doctor --json` | Clean | **0** | 0 | **PASS** |

## New Tests Added in v0.2.0

- `showcase/tauri/sidecar/test/notch-personality.test.mjs` — verifies `FRIDAY`, `ULTRON`, and `JARVIS` LED renderer dispatch order in `notch.js`.
- `showcase/tauri/sidecar/test/chat.test.mjs` — verifies lazy tool catalog, unknown rejection, dedupe, permission invariants, batched pruning, and `withoutLookups`.
- `showcase/tauri/sidecar/test/models.test.mjs` — verifies retired model ID migration across all 5 slots, idempotency, malformed configs, and error safety.
- `showcase/tauri/sidecar/test/traymenu.test.mjs` — verifies idle/busy/workspace/update/macOS tray menu states and no duplicate IDs.
- `showcase/tauri/sidecar/test/settings-v2.test.mjs` — verifies `keepReplies` persistence, `clapSensitivity` clamping (`0.10–0.95`), and live `voice_config` updates.
- `showcase/tauri/sidecar/test/efficiency-v2.test.mjs` — verifies personality token budget ceiling (≤ 260 tokens), tool-history pruning bounds, and records Node RSS.
- `showcase/tauri/src-tauri/src/voice_test.rs` — 5 unit tests for `for_sidecar` message routing and `exit_summary` / `note_exit`.
- `showcase/tauri/src-tauri/hands-win/src/act_test.rs` — 8 unit tests for typing, emoji UTF-16 surrogates, hover waits, revealed controls, `nearest_after`, and window tracking.

## Measured Efficiency (Synthetic, Actual Runs)

- `chatHistory` pruning (`efficiency-v2.test.mjs`, 20-turn tool-heavy conversation): **`84,500` chars → `16,370` chars** (`80.6%` reduction in retained tool history).
- `efficiency-v2.test.mjs` Node process RSS: **`48.3 MB`**.
- `chat.test.mjs` lazy schema catalog (8 core tools + 3 extra tools): **`1,551` → `1,521` chars** (savings grow substantially with full 20+ tool sets).

## Compiler Warnings

- `src-tauri`: 3 non-blocking warnings (`unused_mut` in `main.rs:1018`, unused `TRAY_ART` / `tray_image`).

## Physical / Manual Tests (Not Automated)

| Check | Status |
| --- | --- |
| Physical mic `"Hey Jarvis"` / `"Hey Friday"` / `"Hey Ultron"` | **NOT TESTED** (requires live mic) |
| Wrong-personality wake phrase rejection on live mic | **NOT TESTED** (requires live mic) |
| Physical acoustic double-clap (all 3 personalities & wake-off) | **NOT TESTED** (requires live mic) |
| Live upgrade from `v0.1.0` installer preserving `%USERPROFILE%\BuddyOS\Data` | **NOT TESTED** (awaiting user acceptance) |
