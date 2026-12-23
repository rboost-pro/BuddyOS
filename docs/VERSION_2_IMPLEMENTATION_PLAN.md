# BuddyOS Version 2 (`0.2.0`) Implementation Plan

**Baseline:** `v0.1.0` (`master` @ `8a1763c`)  
**Target:** `v0.2.0` (`BuddyOS_0.2.0_x64-setup.exe`)  
**Reference:** Official Roamies `0.1.64` (`C:\Users\rudra\Downloads\Roamies-main.zip`, read-only)  
**Hardware target:** Intel i3-1215U / 8 GB RAM / Windows 11 (primary), i5-12400F / 16 GB / RTX 3060 (secondary).

## Stages & Acceptance Criteria

| Stage | Scope | Key Files | Required Tests | Risk / Rollback |
| --- | --- | --- | --- | --- |
| **A. Repo hygiene** | Untrack `ModuleAnalysisCache`, ignore `.remember/` and `release/`, commit audit docs | `.gitignore`, `docs/*.md` | `git ls-files`, secret scan | Low; `git revert` |
| **B. Notch visuals** | Fix `notch.js:510` so `friday` and `ultron` render their LED visuals instead of legacy blob | `showcase/roamies/notch.js`, `test/notch-personality.test.mjs` | Automated rendering test for all 3 personalities | Low; pure renderer branch |
| **C. Chat efficiency** | Port `chat.mjs` (`chatHistory` 16 KB batched tool-history pruning + `LOAD_TOOLS` lazy tool-schema catalog) adapted for BuddyOS `@kenkaiiii/gg-agent` `5.109.0` | `sidecar/chat.mjs`, `sidecar/test/chat.test.mjs` | Core tools, on-demand load, unknown reject, dedupe, pruning, permission invariants | Medium; standalone tested helper, does not break existing tools |
| **D. Model migration** | Port `models.mjs` (`updateModelPicks`) safely migrating retired model IDs across default, `lastModels`, `heavy`, `crew`, `fallbacks` | `sidecar/models.mjs`, `sidecar/sidekick.mjs`, `sidecar/test/models.test.mjs` | All 5 slots, malformed configs, no provider switch, idempotency | Low; opt-in only when successor exists on same provider |
| **E. Voice & hands tests** | Adapt `voice_test.rs` & `act_test.rs` for BuddyOS `src-tauri` & `hands-win` | `src-tauri/src/voice.rs`, `src-tauri/src/voice_test.rs`, `hands-win/src/act_test.rs` | `cargo test` in `src-tauri`, `voice-win`, `hands-win` | Low; test-only coverage |
| **F. Tray menu** | Port `traymenu.mjs` (hide `Stop` when idle, show active model & personality, avoid duplicates) | `sidecar/traymenu.mjs`, `sidecar/sidekick.mjs`, `sidecar/test/traymenu.test.mjs` | Idle/busy/login/update/mac menu state tests | Low; clean pure function |
| **G. Missing settings UI** | Wire `keepReplies` toggle, `clapSensitivity` slider (live update via `voiceConfig()`), and check `fishLong*` backend support | `showcase/panel/panel.js`, `sidecar/sidekick.mjs`, `sidecar/test/settings-v2.test.mjs` | Persistence, validation, reset-to-default, live voice config emit | Low; preserves existing defaults |
| **H. Efficiency tests** | Add lightweight startup/idle efficiency & prefix stability tests adapted for BuddyOS | `sidecar/test/efficiency-v2.test.mjs` | Tool schema size delta, idle timer/memory check | Low; test-only |
| **I. Arch map & docs** | Add `.buddyos-feature-map.json`, `docs/FUTURE_ROADMAP.md`, `docs/RELEASE_NOTES_v0.2.0.md`, `docs/VERSION_2_TEST_REPORT.md`, update `README.md` & `CHANGELOG.md` | Root & `docs/` | Path validity verification | Low |
| **J. Build & release prep** | Bump version `0.1.0` → `0.2.0`, run full test suites + Doctor, bundle sidecar, build `BuddyOS_0.2.0_x64-setup.exe`, archive + checksum, tag `v0.2.0` | Manifests, `BuddyOS-Releases/v0.2.0/` | Full automated suite + installer hash | Never overwrite v0.1.0 |

## Explicitly Out of Scope
- Upgrading `@kenkaiiii/gg-*` from `5.109.0` to `8.3.0` (deferred to dedicated branch).
- Adding extra personalities beyond `FRIDAY`, `JARVIS`, `ULTRON`.
- Bundling the ~670 MB Parakeet model inside the NSIS installer.
- Replacing SQLite + FTS5 project-scoped workspaces or adding a vector DB.
- Pushing to GitHub (will remain local until manual user acceptance).
