# BuddyOS v0.3.0 Third-Party License Audit

**Date:** 2026-12-23

- **Project license:** `AGPL-3.0` (`LICENSE` preserved verbatim).
- **Upstream base:** [Roamies](https://github.com/KenKaiii/Roamies) (Ken Kai & contributors, `AGPL-3.0`) — acknowledged in `README.md` and `THIRD_PARTY_NOTICES.md`.
- **Retained GG packages:** `@kenkaiiii/gg-agent`, `gg-ai`, `gg-core`, and `ggcoder` (`5.109.0`, `AGPL-3.0-only`). `ggcoder` is patched at postinstall via `scripts/patch-ggcoder.mjs` to strip only `@anthropic-ai/claude-agent-sdk`.
- **Removed proprietary dependency:** `@anthropic-ai/claude-agent-sdk@0.3.321` is no longer installed, bundled, or distributed.
- **Other bundled runtimes/assets:** Node.js `v24.22.2` (MIT), Tauri 2 (MIT OR Apache-2.0), `zod` `4.6.7` (MIT), ONNX Runtime `1.31.0` (MIT), `parakeet-rs` `0.4.3` (MIT OR Apache-2.0), Doto/Martian Mono/Readex Pro fonts (SIL OFL 1.1), Natural Earth (Public domain), VC++ redistributables (Microsoft redistributable terms).
- **External (not bundled):** NVIDIA Parakeet TDT 0.6B v3 ONNX (CC BY 4.0).
- **Disclaimer:** Technical inventory only, not legal advice.
