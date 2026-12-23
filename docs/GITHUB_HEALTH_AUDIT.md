# BuddyOS GitHub Health Audit

**Date:** 2026-12-24  
**Repository:** `https://github.com/rboost-pro/BuddyOS`  
**Local baseline:** `master` @ `80c0be4` (`v0.3.0` tagged; `v0.1.0` & `v0.2.0` intact)

> **Note:** GitHub CLI (`gh.exe`) is not installed on this machine, so remote GitHub Actions run logs and repository settings were not directly fetched. All findings below are verified directly against the actual local workflow files, `README.md`, and release archives.

## Issues Found & Fixed

| # | File / Job | Actual Error / Issue | Root Cause | Category | Fix Applied | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `.github/workflows/ci.yml` (`on.push/pull_request`) | Triggers only on `branches: [main]` | BuddyOS default branch is `master`, not `main` | Configuration | Updated to `branches: [master]` | Static YAML check |
| 2 | `.github/workflows/ci.yml` (`actions/checkout@v7`, `setup-node@v7`) | Non-existent action major versions (`@v7`) | Upstream placeholder / typo | Configuration | Updated to `@v4` | Static YAML check |
| 3 | `.github/workflows/ci.yml` (multiple steps) | References `roamies-voice`, `roamies-hands`, `roamies.exe`, `ROAMIES_DATA_DIR`, `Roamies/Data` | Leftover upstream Roamies branding | Configuration | Updated to `buddyos-voice`, `buddyos-hands`, `buddyos.exe`, `BUDDYOS_DATA_DIR`, `BuddyOS/Data` | Static YAML check |
| 4 | `.github/workflows/release.yml` | Unconditionally requires Apple signing & minisign secrets; uses `@v7` actions and `Roamies` names | Upstream signed-release workflow | Configuration / Secrets | Added dedicated `cross-platform-release.yml` supporting unsigned historical-tag builds (`v0.1.0`, `v0.2.0`, `v0.3.0`) on native Linux/macOS runners | Static YAML check |
| 5 | `README.md` | Embeds old Roamies poster (`docs/art/hero.gif`), lists only `"Hey Jarvis"`, and still lists `@anthropic-ai/claude-agent-sdk` as a limitation | Leftover pre-v0.3.0 content | Documentation | Removed Roamies poster, documented all 3 wake phrases, removed stale SDK note, preserved AGPL-3.0 + Roamies + KenKaiii attribution | Manual diff review |
| 6 | Website hosting | No `website/` directory or Pages workflow existed | Not yet created | Missing feature | Added `website/` + `.github/workflows/pages.yml` | Local syntax & link checks |
