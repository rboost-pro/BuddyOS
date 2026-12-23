# BuddyOS v0.3.0 Release Acceptance Report

**Date:** 2026-12-23  
**Platform:** Windows 11 (x64)

| Area | Check | Status | Evidence |
| --- | --- | --- | --- |
| Versioning | All 5 manifests + `package-lock.json` + `.buddyos-feature-map.json` + PE VersionInfo | **PASS** | All report `0.3.0` |
| SDK removal | `npm ls @anthropic-ai/claude-agent-sdk` & bundle scan | **PASS** | `(empty)`, `BUNDLE_SDK_HITS=0` |
| GG retention | `npm ls @kenkaiiii/gg-agent` & `@kenkaiiii/ggcoder` | **PASS** | Both `5.109.0` |
| Patch hardening | Wrong version, bad content, lockfile-only, idempotency | **PASS** | Verified in disposable dirs |
| Sidecar tests | All 90 test files | **PASS** | Re-run `wake-personality.test.mjs` after deterministic fix |
| Rust & helper suites | `buddyos-voice`, `buddyos-hands`, `buddyos`, `hands --self-test` | **PASS** | `42/42`, `9/9`, `19/19`, `57/57` |
| Doctor | Disposable profile | **PASS** | Safety guards, offline, headroom (`1.01 GB` free) |
| Physical mic / double-clap | Live acoustic tests across 3 personalities | **NOT TESTED** | Requires live hardware |
| Fresh & v0.2.0 upgrade install | Automated GUI install execution | **NOT TESTED** | Not run to preserve user profile |
| Live cloud/MCP OAuth | External endpoints | **NOT TESTED** | No live credentials exercised |
