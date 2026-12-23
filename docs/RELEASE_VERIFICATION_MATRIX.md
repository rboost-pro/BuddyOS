# BuddyOS Release Verification Matrix

**Date:** 2026-12-24

| Component / Deliverable | Status | Evidence / Verification Level |
| --- | --- | --- |
| CI — Sidecar Tests & Website Check (`b0d580b`) | **PASSED** | Run `51417957564`, Job `158878791954`: `completed / success` |
| CI — Rust & Helper Checks (`windows-latest`, `b0d580b`) | **PASSED** | Run `51417957564`, Job `158878791449`: `completed / success` |
| CI — Rust & Helper Checks (`ubuntu-24.04`, `b0d580b`) | **PASSED** | Run `51417957564`, Job `158878792104`: `completed / success` |
| `v0.1.0` Windows x64 NSIS | **PACKAGED & SHA-256 VERIFIED** | `301A2B189BCBF1D533FEA3832AF1A1CD54F6C467653355AE4535A622763D3EE8` |
| `v0.2.0` Windows x64 NSIS | **PACKAGED & SHA-256 VERIFIED** | `E6E54E2D9C5A2E01BDF3D4DB1AAF026F4D79A41C2C4FC6FDBA974D1FF9811A79` |
| `v0.3.0` Windows x64 NSIS | **PACKAGED & SHA-256 VERIFIED** | `487FDAED515B1F8E2EAC57C851F3AEDF1CE0FFCA34F6D479A3E6A74CFFB08C70` |
| `v0.1.0`–`v0.3.0` Linux x86_64 | **BLOCKED (needs GitHub Actions dispatch)** | Workflow prepared with ephemeral `linux-overlay` patch |
| `v0.1.0`–`v0.3.0` macOS arm64 / x86_64 | **BLOCKED (needs GitHub Actions dispatch)** | Workflow prepared (unsigned ad-hoc DMG) |
| Official Website Redesign (`website/`) | **TESTED & PASSED** | Playwright QA across 5 viewports, 0 errors, 7 screenshots |
| GitHub Pages Live Deployment | **BLOCKED (owner setting)** | API returns `404 Not Found` (enable Source: GitHub Actions) |
| GitHub Releases Publication | **BLOCKED (no local `gh`/token)** | API returns `0` published releases |
| Repo About / Topics | **BLOCKED (no local `gh`/token)** | Recommended copy documented in `README.md` |
| Historical Tags Integrity | **VERIFIED UNCHANGED** | `v0.1.0`, `v0.2.0`, `v0.3.0` match original SHAs |