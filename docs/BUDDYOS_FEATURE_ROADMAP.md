# BuddyOS Feature Roadmap (Decision Shortlist)

> Companion to [ROAMIES_VS_BUDDYOS_AUDIT.md](ROAMIES_VS_BUDDYOS_AUDIT.md).  
> Baseline: BuddyOS `8a1763c` vs official Roamies `0.1.64`.  
> Goal: Keep BuddyOS lightweight (Intel i3-1215U / 8 GB RAM / Windows 11), local-first, and focused on its three-personality architecture.

---

## Build Now (Before / Right After `v0.1.0`)

1. **Physical mic & double-clap acceptance test (`P0`)**
   - Install rebuilt `BuddyOS_0.1.0_x64-setup.exe` and verify `"Hey Jarvis"`, `"Hey Friday"`, `"Hey Ultron"`, wrong-phrase rejection, and independent double-clap on real hardware.
2. **Repository hygiene cleanup (`P0`)**
   - Untrack `showcase/tauri/sidecar/Microsoft/Windows/PowerShell/ModuleAnalysisCache` and add `.remember/` to `.gitignore` before publishing to GitHub.
3. **Fix `notch.js:510` lens for `FRIDAY` & `ULTRON` (`P1`)**
   - Eliminates the legacy blob fallback in the compact notch capsule so all 3 personalities render consistently everywhere.
4. **Port `chat.mjs` lazy tool loading + batched tool-history pruning (`P1`)**
   - The single highest-value feature from Roamies `0.1.64`: keeps only 8 core tools loaded upfront (`load_tools` fetches the rest on demand) and retires old tool outputs in 16 KB batches to preserve prompt caches. Saves tokens, latency, and RAM—ideal for 8 GB laptops and local LLMs.
5. **Port `models.mjs` retired-model auto-migration (`P1`)**
   - Automatically updates saved model picks when providers deprecate IDs across default, `lastModels`, `heavy`, `crew`, and `fallbacks`.
6. **Port `voice_test.rs` & `act_test.rs` (`P1`)**
   - Lightweight, zero-runtime-cost Rust tests hardening voice message routing and Windows UI automation logic.

---

## Worth Adding Next (`v0.1.x`)

7. **Port `traymenu.mjs` (`P2`)**
   - Cleaner, unit-tested tray menu that hides `Stop` when idle and shows the active model in the status line.
8. **Wire `Keep replies up` toggle in Panel (`P2`)**
   - Completes an existing `DEFAULTS` key so users can pin longer explanations/cards until dismissed.
9. **Double-clap sensitivity slider in Listening settings (`P2`)**
   - Exposes `clapSensitivity` (default `0.5`) directly in the UI for different room acoustics and laptop mics.
10. **Port `efficiency.mjs` & `startup.test.mjs` / `idle.test.mjs` (`P2`)**
    - Protects idle CPU/RAM efficiency on battery-powered laptops.

---

## Future / Optional

11. **Wire `fishLong*` (`Reminders and agent reports`) TTS tiering UI (`P3`)**
    - Only needed if Fish Audio API cost on long replies matters to you.
12. **Evaluate `parakeet-rs` `0.4.4` and `@kenkaiiii/gg-*` `8.3.0` (`gg-engine`) (`P3`)**
    - Do this in a dedicated branch after `v0.1.0` ships; `ggcoder` → `gg-engine` is a major upstream change that needs full regression testing.

---

## Explicitly Excluded

- The 5 extra Roamies character looks (keep BuddyOS tightly focused on `FRIDAY`, `JARVIS`, `ULTRON`).
- Replacing SQLite + FTS5 project-scoped workspaces with a flat store or a heavy local vector DB.
- Bundling the 670 MB Parakeet speech model inside the NSIS installer.
