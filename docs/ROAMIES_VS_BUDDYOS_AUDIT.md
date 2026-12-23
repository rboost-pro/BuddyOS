# Roamies vs BuddyOS: Comprehensive Technical Audit

> **Audit type:** Read-only source comparison (no application code, dependencies, archives, or user data modified).  
> **Date:** 2026-12-23

---

## Part 1: Executive Summary

### Comparison Baseline

| Attribute | Official Roamies | BuddyOS |
| --- | --- | --- |
| **Source location** | `C:\Users\rudra\Downloads\Roamies-main.zip` (extracted read-only to `%TEMP%\roamies-official-audit\Roamies-main`) | `C:\Users\rudra\Downloads\BuddyOS` (`C:\Users\rudra\Documents\BuddyOS` does not exist) |
| **Version / Commit** | Tauri `0.1.64` (archive SHA-256: `08FB5999066D97174E53D4FB8D73680E2001386624702F37ECA20610560FF9E8`, `29,862,985` bytes) | Tauri/sidecar `0.1.0`, branch `master` @ `8a1763c` (forked from Roamies ~`0.1.53` era) |
| **Agent framework** | `@kenkaiiii/gg-agent`, `gg-ai`, `gg-core`, `gg-engine` `8.3.0` | `@kenkaiiii/gg-agent`, `gg-ai`, `gg-core`, `ggcoder` `5.109.0` |
| **Claude SDK** | `@anthropic-ai/claude-agent-sdk` `0.3.337` | `@anthropic-ai/claude-agent-sdk` `0.3.321` |
| **Validation** | `zod` `4.6.7` | `zod` `4.6.7` |
| **Node runtime** | `v24.22.2` | `v24.22.2` |
| **Voice engine** | `parakeet-rs` `0.4.4`, ONNX Runtime `1.31.0` | `parakeet-rs` `0.4.3`, ONNX Runtime `1.31.0` |
| **License** | AGPL-3.0 | AGPL-3.0 |
| **Tracked source files compared** | `307` (excl. `node_modules`, `target`, `dist`, `binaries`, `gen`, `onnxruntime`, `vcruntime`) | `349` (same exclusions) |
| **File delta** | `30` files only in Roamies | `72` files only in BuddyOS (incl. `.remember/` hook logs and `ModuleAnalysisCache`), `132` modified |

### Overall Assessment

BuddyOS is **not** simply a rebrand of Roamies—it has diverged meaningfully into a focused **local-first Windows AI companion** with:
- a tighter, token-budgeted **three-personality engine** (`FRIDAY`, `JARVIS`, `ULTRON`) with matching 2D LED-matrix visuals and themes,
- **personality-specific wake phrases** (`Hey Jarvis`, `Hey Friday`, `Hey Ultron`) with live zero-restart switching,
- **independent local double-clap activation** sharing the single 16 kHz mic stream,
- **project-scoped SQLite + FTS5 workspaces**,
- a **first-class CLI + named-pipe live IPC** with Windows PATH integration, and
- an integrated **Doctor diagnostic tool**.

Meanwhile, official **Roamies `0.1.64`** has continued evolving upstream and holds **several high-value efficiency, UX, and testing advantages**—most notably `chat.mjs` (`ApiChat` lazy tool loading + batched tool-history pruning for cache efficiency), `models.mjs` (retired-model auto-migration), `traymenu.mjs`, `Keep replies up`, `fishLong` cost-saving model tiering, and stronger unit/regression tests (`voice_test.rs`, `act_test.rs`, `efficiency.mjs`).

---

## Part 2: Complete Feature Matrix

Classification legend: **Shared** | **BuddyOS advantage** | **Roamies advantage** | **Partially implemented** | **UI only** | **Different approach** | **Not verified**

### A. Core Assistant

| Feature | Classification | Roamies `0.1.64` | BuddyOS `8a1763c` | Key Source / Notes |
| --- | --- | --- | --- | --- |
| Streaming chat & context | Shared | `sidekick.mjs` + `chat.mjs` | `sidekick.mjs` | Both stream via `@kenkaiiii/gg-agent`. |
| Lazy tool loading (`load_tools`) | **Roamies advantage** | `chat.mjs` (`CHAT_TOOLS` + `LOAD_TOOLS`) keeps 8 core tools loaded, fetches others on demand | All tool schemas loaded upfront | Cuts prompt overhead & improves local/small-model TTFT. |
| Batched tool-history pruning | **Roamies advantage** | `chat.mjs` (`chatHistory`, `TOOL_BATCH_CHARS = 16_000`) | Not present | Stabilizes prompt cache and bounds context growth. |
| Retired model auto-migration | **Roamies advantage** | `models.mjs` (`updateModelPicks`) | Not present | Safely migrates retired model IDs across default/heavy/crew/fallbacks. |
| Agent framework generation | **Roamies advantage** | `gg-*` `8.3.0` (`gg-engine`) | `gg-*` `5.109.0` (`ggcoder`) | Major version gap; requires migration testing if upgraded. |
| Three-personality engine | **BuddyOS advantage** | 8 character looks (`classic`, `jarvis`, `glayos`, `ultren`, `anime`, `sarah`, `adrian`, `rita`) | Strictly 3 personalities (`friday`, `jarvis`, `ultron`), ≤ 260 tokens each, zero leakage, shared safety invariant | `personalities.mjs`, `test/personality.test.mjs`. |
| Subagents & delegation | Shared | `subagents.mjs`, `delegate` (`ask`/`auto`), `crew` | Same core module | `subagents.mjs` near-identical (-63 B delta). |
| Hybrid model routing & backups | Shared | `route.mjs`, `heavy`, `fallbacks` | Same core module | `route.mjs` +377 B upstream tweaks. |
| Local models (Ollama/LM Studio/OpenAI-compat) | Shared | Supported | Supported | Both require vision + tool-calling; BuddyOS has local-model gating tests. |
| Lite mode (low-resource prompt) | Shared | `lite.mjs` | `lite.mjs` (integrated with `personalityBlock`) | Tested in `personality.test.mjs`. |

### B. Voice System

| Feature | Classification | Roamies `0.1.64` | BuddyOS `8a1763c` | Key Source / Notes |
| --- | --- | --- | --- | --- |
| Offline ASR (Parakeet TDT 0.6B v3) | Shared | `voice-win` + `parakeet-rs` `0.4.4` | `voice-win` + `parakeet-rs` `0.4.3` | Both run locally on ONNX Runtime `1.31.0`. |
| Model storage path | **BuddyOS advantage** | Install/local dir | `%USERPROFILE%\BuddyOS\Data\models` (`voicemodel.mjs`) | Survives NSIS upgrades/reinstalls. |
| Wake word | **BuddyOS advantage** | Single configurable name (`wakename.mjs`) | Personality-driven: `Jarvis`, `Friday`, `Ultron` with live zero-restart switching | `personalities.mjs`, `wakename.mjs`, `voice-win/src/main.rs`, `wake.rs`. |
| Double-clap activation | **BuddyOS advantage** | Not present | Local 16 kHz DSP (`voice-win/src/clap.rs`), independent of `wakeWord` toggle, never sends clap audio to ASR | 42/42 unit tests pass; physical acoustic test pending. |
| Continuous/live conversation | Shared | `live.mjs` | `live.mjs` (identical, 0 B delta) | Ends on goodbye, Esc, or idle timeout. |
| Spoken replies (Fish / Gemini / VoiceStudio) | Shared | `fish.mjs`, Gemini TTS, VoiceStudio | Same providers | Upstream `fish.mjs` +277 B. |
| Long-reply TTS model tiering (`fishLong*`) | **Roamies advantage** | `fishLongModel`, `fishLongAfter`, `fishLongApp` + panel UI | Keys in `DEFAULTS`, panel toggle missing | Cuts Fish Audio billing on long replies/agent alerts. |
| Push-to-talk & mic picker | Shared | `voice-win`, `voice.rs`, panel picker | Same | Both support single mic stream & auto-retry backoff. |
| Voice IPC unit tests | **Roamies advantage** | `src-tauri/src/voice_test.rs` | Not present | Tests `for_sidecar` & exit summary without GUI. |
| Physical mic acceptance | **Not verified** | Not tested here | Pending live mic verification on rebuilt installer | Automated unit/IPC tests pass. |

### C. Visual Interface & Companion

| Feature | Classification | Roamies `0.1.64` | BuddyOS `8a1763c` | Key Source / Notes |
| --- | --- | --- | --- | --- |
| LED-matrix personality visuals | **BuddyOS advantage** | `jarvis.js` + `people.js` (8 looks) | `jarvis.js`, `friday.js`, `ultron.js` + central `theme.js` | Consistent accent palettes across overlay, panel, onboarding. |
| Notch capsule lens | **Partially implemented** | Supports `jarvis`, `people`, `classic` blob | `notch.js:510` falls back to legacy blob for `friday`/`ultron` | Known limitation documented in BuddyOS `README.md`. |
| Panel UI (`panel.js`) | **Roamies advantage** | `129,389 B` (newer polish: `compactReactions`, `Keep replies up`, `Reminders and agent reports`) | `116,911 B` (-12,478 B behind upstream) | Core pages shared. |
| `Keep replies up` toggle | **Roamies advantage** | Wired in `panel.js` & `sidekick.mjs` | Key in `DEFAULTS`, UI toggle missing | Useful for reading longer cards/explanations. |
| Tray menu module | **Roamies advantage** | `traymenu.mjs` (hides `Stop` when idle, cleaner status, unit-tested) | Inline in `sidekick.mjs` | Small, clean refactor to adopt. |
| Cards, charts, timelines, 3D, quizzes | Shared | `showcase/roamies/` + `draw.mjs` | Same base | Visual walkthroughs & drawings inherited. |
| Ask-bar Windows focus fix | **BuddyOS advantage** | Standard Tauri focus | `AttachThreadInput` + `BringWindowToTop` + `SetForegroundWindow` | Fixed focus-loss loop on Windows 11. |
| Game mode (fullscreen sidebar) | Shared | `sidebar.js`, `fullscreen.rs` | Same | Moves companion aside during fullscreen games. |
| Internationalisation & Arabic RTL | Shared | `Readex Pro` Arabic font, speech lang list | Same | Both include `Readex Pro` under SIL OFL 1.1. |

### D. Automation, Computer Use & Routines

| Feature | Classification | Roamies `0.1.64` | BuddyOS `8a1763c` | Key Source / Notes |
| --- | --- | --- | --- | --- |
| Windows UIA + OCR hands helper | Shared | `hands-win` | `hands-win` (`--self-test` passes 57/57) | Both block terminals/password apps and prompt on risky labels. |
| Hands helper logic unit tests | **Roamies advantage** | `hands-win/src/act_test.rs` | Not present | Extra coverage for hover, emoji typing, window tracking. |
| Scheduled jobs / Routines | Shared | `agents.mjs` + Abilities → Routines | Same (`agents.mjs` +465 B upstream) | Background jobs persist locally. |
| Morning Briefing / Focus mode | Shared | Both present | Both present | Both support Todoist toggle. |
| Approval / safety guards | Shared | `allowActions: false` default, `skipAllow` | Same (`doctor.mjs` verifies `safety.mjs`) | Safe by default. |

### E. Skills, Extensibility & CLI

| Feature | Classification | Roamies `0.1.64` | BuddyOS `8a1763c` | Key Source / Notes |
| --- | --- | --- | --- | --- |
| Skills & auto-learning | Shared | `skills.mjs` (0 B delta) | `skills.mjs` | Identical implementation. |
| MCP connections & trust | Shared | `mcpTrust`, `mcpTrustAll` | Same | Per-connection or global trust. |
| First-class CLI & live IPC | **BuddyOS advantage** | Basic launch flags (`--summon`, `--ask`, `--talk`, `--list`, `--panel`) | `cli.mjs` + `ipc.mjs` (`status`, `personality`, `workspace`, `doctor`, `update`) + `nsis-hooks.nsh` PATH integration | Works both headless and live via named pipe. |
| Doctor diagnostics | **BuddyOS advantage** | Diagnostics dump only | `doctor.mjs` structured checks + tiered safe repair + JSON output | Checks config, personalities, workspaces, voice/ORT, hands, safety, RAM. |

### F. Memory & Workspaces

| Feature | Classification | Roamies `0.1.64` | BuddyOS `8a1763c` | Key Source / Notes |
| --- | --- | --- | --- | --- |
| Flat memory, facts & commitments | Shared | `store.mjs` (57 B delta) | `store.mjs` | Identical core. |
| Project-scoped workspaces | **BuddyOS advantage** | Not present (single global store) | `workspaces.mjs` (SQLite + FTS5 memory, isolated sessions & working dirs) + adversarial isolation tests | Keep this architecture; do not replace. |

---

## Part 3: Settings Comparison

| Setting | Purpose | Default (BuddyOS) | Storage | BuddyOS Equivalent | Useful to Add? |
| --- | --- | --- | --- | --- | --- |
| `provider`, `model`, `lastModels` | Active AI backend & model | `null`, `null`, `{}` | `settings.json` | Yes | Add `updateModelPicks` from `models.mjs` |
| `personality` / `look` | Active companion identity | `'jarvis'` | `settings.json` | **Yes (BuddyOS 3-personality)** | Keep |
| `wakeWord` | Enable spoken wake phrase | `false` | `settings.json` | Yes | Keep |
| `wakeName` | Spoken wake name | Follows personality (`Jarvis`/`Friday`/`Ultron`) | `settings.json` (synced) | **Yes (auto-synced)** | Keep |
| `clapWake` / `clapSensitivity` / `clapMinMs` / `clapMaxMs` | Local double-clap detection | `true` / `0.5` / `150` / `700` | `settings.json` | **Yes (BuddyOS unique)** | Expose sensitivity slider in panel if desired |
| `voice`, `autoListen`, `listenEvery`, `listenSecs`, `liveVoice`, `snoozeListen` | Mic & hands-free flow | `true`, `false`, `false`, `8`, `false`, `true` | `settings.json` | Yes | Keep |
| `replies`, `tts`, `fishModel`, `geminiModel`, `studioSpeak` | Spoken reply mode & provider | `'text'`, `'fish'`, etc. | `settings.json` | Yes | Keep |
| `keepReplies` | Keep reply card on screen until dismissed | `false` (`DEFAULTS`) | `settings.json` | **UI toggle missing** | **Yes (P1)** |
| `fishLongModel`, `fishLongAfter`, `fishLongApp` | Switch to cheaper TTS model on long replies / app alerts | `null`, `400`, `false` | `settings.json` | **UI toggle missing** | **Yes (P2)** |
| `lite` | Low-resource prompt mode | `false` | `settings.json` | Yes | Keep |
| `hybrid`, `heavy`, `subagents`, `delegate`, `crew`, `backups`, `fallbacks`, `efforts` | Routing, subagents, backups, reasoning effort | `false` / `{}` / `'ask'` | `settings.json` | Yes | Keep |
| `notch` (`off`/`drop`/`spread`) | Companion position style | `'off'` | `settings.json` | Yes | Fix `notch.js:510` lens for `friday`/`ultron` |
| `size` (`default`/`small`/`cursor`) | Companion size | `'default'` | `settings.json` | Yes | Keep |
| `avatarPin` | Pin companion position | `null` | `settings.json` | Yes | Keep |
| `allowActions`, `skipAllow`, `mcpTrust`, `mcpTrustAll` | Safety & permission controls | `false`, `false`, `{}`, `false` | `settings.json` | Yes | Keep |
| `keys` | Global shortcuts | `Ctrl+Shift+{S,A,L}`, `Ctrl+Alt` talk | `settings.json` | Yes | Keep |
| `workspace` | Active project workspace | `'default'` | `settings.json` | **Yes (BuddyOS unique)** | Keep |
| `openAtLogin`, `sound`, `volume` | Startup & audio | `false`, `true`, `100` | `settings.json` | Yes | Keep |
| Updater endpoint | In-app updates | Unconfigured (reports `unconfigured`) | `tauri.conf.json` | Cleanly handled | Only when hosting releases |

All listed settings persist in `%USERPROFILE%\BuddyOS\Data\settings.json` across restarts; credentials remain isolated in Windows DPAPI / `~/.gg/auth.json`.

---

## Part 4: Roamies Advantages (Worth Considering)

1. **`chat.mjs` (`ApiChat` + `load_tools` + `chatHistory`)** — Biggest architectural win in Roamies `0.1.64`. Reduces initial tool schema tokens, keeps prompt cache warm, and lowers latency/memory for both cloud and local models.
2. **`models.mjs` (`updateModelPicks`)** — Prevents broken configs when providers retire old model IDs.
3. **`traymenu.mjs`** — Cleaner, testable tray menu (hides `Stop` when idle, displays active model).
4. **Panel toggles `Keep replies up` and `Reminders and agent reports` (`fishLong*`)** — Small UI additions completing already-defined settings keys.
5. **Expanded headless test suite** (`voice_test.rs`, `act_test.rs`, `efficiency.mjs`, `prefix.test.mjs`, `idle.test.mjs`, `startup.test.mjs`, `panel.test.mjs`).
6. **`.gg-feature-map.json`** — Concise feature-to-file architecture index.
7. **Newer upstream deps** (`gg-*` `8.3.0`, `parakeet-rs` `0.4.4`, `claude-agent-sdk` `0.3.337`) — evaluate cautiously in a dedicated branch.

---

## Part 5: BuddyOS Advantages (Keep & Protect)

1. **Three-personality engine** (`personalities.mjs`) with strict token budgets (≤ 260 tokens), zero inactive-profile leakage, and shared safety/factuality invariants.
2. **Personality-specific wake words** (`Hey Jarvis` / `Hey Friday` / `Hey Ultron`) with live zero-restart switching (`wake-personality.test.mjs`).
3. **Independent local double-clap detector** (`voice-win/src/clap.rs`) on the single shared mic stream, zero ASR overhead for claps.
4. **Project-scoped workspaces** (`workspaces.mjs`, SQLite + FTS5) with adversarial isolation tests.
5. **CLI & live named-pipe IPC** (`cli.mjs`, `ipc.mjs`) with NSIS PATH hooks.
6. **BuddyOS Doctor** (`doctor.mjs`) with structured JSON output and tiered safe repair.
7. **External Parakeet model storage** (`%USERPROFILE%\BuddyOS\Data\models`) outside the install directory.
8. **Windows Ask-bar focus fix** and **clean unconfigured updater handling**.

---

## Part 6: High-Value Additions

See the prioritized shortlist in `docs/BUDDYOS_FEATURE_ROADMAP.md` (lazy tool loading + history pruning, retired-model migration, `notch.js` lens fix for `friday`/`ultron`, `traymenu.mjs`, `Keep replies up` UI toggle, `voice_test.rs` & `act_test.rs`, `fishLong*` UI toggle, and removing tracked `ModuleAnalysisCache` / `.remember` noise).

---

## Part 7: Features to Avoid

- **All 8 Roamies character looks** — BuddyOS intentionally focuses on 3 cohesive personalities (`FRIDAY`, `JARVIS`, `ULTRON`); adding 5 unrelated characters dilutes UX and maintenance.
- **Replacing SQLite + FTS5 workspaces with a flat store or vector DB** — Adds heavy RAM/disk overhead (bad for i3/8 GB) with no clear benefit over FTS5 for local project notes and chat history.
- **Bundling the ~670 MB Parakeet model inside the NSIS installer** — Bloats installer size and causes unnecessary redownloads on updates.
- **Blindly upgrading `@kenkaiiii/gg-*` from `5.109.0` to `8.3.0`** — Breaking major jump (`ggcoder` → `gg-engine`); only attempt with a dedicated migration & full regression run.
- **Redundant marketing/sponsor links or upstream updater endpoints** — Not applicable to BuddyOS.

---

## Part 8: Performance Assessment

Target hardware:
- **Primary laptop:** Intel i3-1215U, 8 GB RAM, integrated graphics, Windows 11.
- **Secondary desktop:** Intel i5-12400F, 16 GB RAM, RTX 3060 12 GB.

| Addition | CPU | RAM | Storage | Network | Classification | i3 / 8 GB Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `chat.mjs` (`load_tools` + `chatHistory`) | Lower | Lower | 0 | Reduces tokens | **Lightweight** | **Strongly recommended** |
| `models.mjs` (`updateModelPicks`) | Negligible | Negligible | < 5 KB | None | **Lightweight** | **Recommended** |
| `traymenu.mjs` | Negligible | Negligible | < 5 KB | None | **Lightweight** | **Recommended** |
| `notch.js` FRIDAY/ULTRON lens | Negligible | Negligible | < 2 KB | None | **Lightweight** | **Recommended** |
| `Keep replies up` toggle | Negligible | Negligible | < 5 KB | None | **Lightweight** | **Recommended** |
| `fishLong*` TTS tiering UI | Negligible | Negligible | < 10 KB | Cloud TTS only | **Cloud-dependent** | Optional (if using Fish) |
| `voice_test.rs` / `act_test.rs` / `efficiency.mjs` | Build/test only | 0 runtime | < 50 KB | None | **Lightweight** | **Recommended** |
| `gg-*` `8.3.0` (`gg-engine`) upgrade | Unknown | Unknown | Moderate | None | **Moderate** | Defer until dedicated branch |
| Local vector DB (e.g., embeddings) | High | +300–800 MB | +200 MB+ | None | **Heavy** | **Excluded** |

---

## Part 9: Licensing & Provenance

- Both Roamies (`0.1.64`) and BuddyOS (`0.1.0`) are licensed under **AGPL-3.0**.
- Because BuddyOS is a derivative work of Roamies, porting modules from Roamies `0.1.64` (such as `chat.mjs`, `models.mjs`, `traymenu.mjs`, `voice_test.rs`, `act_test.rs`) is permitted under **AGPL-3.0** provided copyright notices, `LICENSE`, and `THIRD_PARTY_NOTICES.md` remain intact and source is made available with any distributed binaries or network services.
- **Dependency flag:** `@anthropic-ai/claude-agent-sdk` (`0.3.321` in BuddyOS, `0.3.337` in Roamies) is **proprietary** (non-open-source). BuddyOS's `THIRD_PARTY_NOTICES.md` already notes that binary redistribution under AGPL-3.0 should review compatibility or externalize/disable this adapter.
- **Repo hygiene finding:** `showcase/tauri/sidecar/Microsoft/Windows/PowerShell/ModuleAnalysisCache` (86 KB binary) is currently **tracked in Git** in BuddyOS and should be untracked + gitignored in a future cleanup commit. `.remember/` is untracked local IDE hook state and should also be added to `.gitignore`.

---

## Part 10: Recommended Development Roadmap

| Priority | Item | Complexity | Perf Impact | Notes |
| --- | --- | --- | --- | --- |
| **P0** | Complete physical mic & double-clap acceptance on rebuilt `BuddyOS_0.1.0_x64-setup.exe` | Low | None | Required to close release blocker |
| **P0** | Untrack `ModuleAnalysisCache` & gitignore `.remember/` | Trivial | None | Clean repo before GitHub release |
| **P1** | Port `chat.mjs` (`ApiChat` + `load_tools` + `chatHistory`) | Medium | **Positive** (lower RAM/tokens) | Biggest upstream win for i3/8 GB & local LLMs |
| **P1** | Fix `notch.js:510` lens for `FRIDAY` & `ULTRON` | Trivial | Negligible | Completes 3-personality visual parity |
| **P1** | Port `models.mjs` (`updateModelPicks`) | Low | Negligible | Prevents broken retired-model configs |
| **P1** | Port `voice_test.rs` & `act_test.rs` | Low | None (test-only) | Hardens Windows voice/hands regressions |
| **P2** | Port `traymenu.mjs` | Low | Negligible | Cleaner UX & unit-tested tray menu |
| **P2** | Wire `Keep replies up` panel toggle | Low | Negligible | Completes existing `DEFAULTS` setting |
| **P2** | Add double-clap sensitivity slider in Listening settings | Low | Negligible | Lets users tune `clapSensitivity` without editing JSON |
| **P3** | Wire `fishLong*` (`Reminders and agent reports`) UI | Low | Cloud-only | Cost saver for Fish Audio users |
| **P3** | Add `.gg-feature-map.json` | Low | None | Nice architecture index |
| **P3** | Evaluate `@kenkaiiii/gg-*` `8.3.0` (`gg-engine`) & `parakeet-rs` `0.4.4` | High | TBD | Dedicated branch only |
| **Excluded** | All 8 Roamies looks, flat-store replacement, bundling Parakeet in NSIS, vector DB | — | Heavy/redundant | Misaligned with BuddyOS goals |
