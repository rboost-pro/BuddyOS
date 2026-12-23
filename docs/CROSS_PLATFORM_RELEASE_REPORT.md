# BuddyOS Cross-Platform Release Report

**Date:** 2026-12-24  
**Host:** Windows 11 (x64)

## Workflow Configuration

- `.github/workflows/cross-platform-release.yml` builds each exact historical tag (`v0.1.0`, `v0.2.0`, `v0.3.0`) on native runners:
  - `ubuntu-24.04` (`x86_64-unknown-linux-gnu`) → `.AppImage`, `.deb`
  - `macos-latest` (`aarch64-apple-darwin`, `x86_64-apple-darwin`) → unsigned `.dmg` (`APPLE_SIGNING_IDENTITY: '-'`)
- Includes an **ephemeral, Linux-only patch** that adds `--features linux-overlay` to the single `buddyos-overlay` release build command inside checked-out historical tags without modifying tags or committing anything.
- Permanent fix for future releases (`v0.3.1+`) is already committed on `master` in `showcase/tauri/build.sh` (`dae03ef`).
- Explicit non-empty bundle check runs before generating `SHA256SUMS.txt`.

## Execution Status by Platform

| Version | Tag Object SHA | Target Commit SHA | Windows x64 (NSIS) | Linux x86_64 | macOS (arm64 / x86_64) |
| --- | --- | --- | --- | --- | --- |
| `v0.1.0` | `f5dac6272b2ebb6eda4b30e920359a48d17c182c` | `8a1763c608aa860c64c64ec33691d8153d371b65` | **Packaged & SHA-256 verified** | **Blocked locally** (requires GitHub Actions dispatch) | **Blocked locally** (requires GitHub Actions dispatch) |
| `v0.2.0` | `985c71bbfe65b69aba648243469143b9b1a458c3` | `c246b281932e51463b289ba8a45bed5512b43e52` | **Packaged & SHA-256 verified** | **Blocked locally** (requires GitHub Actions dispatch) | **Blocked locally** (requires GitHub Actions dispatch) |
| `v0.3.0` | `ef6dd9b9f1aee1330f1e387e23d3aba01ac2d66a` | `80c0be4803ded4576759df2de748c0011ec66148` | **Packaged & SHA-256 verified** | **Blocked locally** (requires GitHub Actions dispatch) | **Blocked locally** (requires GitHub Actions dispatch) |

## Remaining Blocker

`gh.exe` is not installed locally and no authenticated GitHub API token is configured in this shell, so `workflow_dispatch` runs for `cross-platform-release.yml` cannot be triggered automatically from here. Run **Actions → Cross-Platform Release Builds → Run workflow** once for each tag (`v0.3.0`, `v0.2.0`, `v0.1.0`) in the GitHub UI.