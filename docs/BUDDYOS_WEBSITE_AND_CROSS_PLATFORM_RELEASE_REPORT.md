# BuddyOS Website & Cross-Platform Release Report

**Date:** 2026-12-24  
**Repository:** `https://github.com/rboost-pro/BuddyOS`

## Summary

1. **GitHub Actions Audit & Repair:** Fixed `ci.yml` (branch `main` → `master`, `@v7` → `@v4`, `roamies*` → `buddyos*`, added website JS check & SDK-absence gate). See `docs/GITHUB_HEALTH_AUDIT.md`.
2. **README Cleanup:** Removed the old Roamies `docs/art/hero.gif` poster, updated all 3 personality wake phrases, removed the outdated `claude-agent-sdk` limitation, and preserved full AGPL-3.0 + Roamies + KenKaiii legal attribution.
3. **Interactive 3D Website (`website/`):** Built a zero-dependency static product site with deep charcoal + restrained violet/blue palette, cursor-responsive 3D orbital AI core switching between **JARVIS**, **FRIDAY**, and **ULTRON**, architecture diagram, and verified download links/SHA-256 checksums. See `docs/WEBSITE_IMPLEMENTATION_REPORT.md`.
4. **GitHub Pages Workflow:** Added `.github/workflows/pages.yml` (`https://rboost-pro.github.io/BuddyOS/` once Pages is enabled and pushed).
5. **Cross-Platform Pipeline:** Added `.github/workflows/cross-platform-release.yml` for unsigned native Linux (`ubuntu-24.04`, AppImage/`.deb`) and macOS (`macos-latest`, `aarch64`/`x86_64` DMG) builds of exact tags `v0.1.0`, `v0.2.0`, and `v0.3.0`. See `docs/CROSS_PLATFORM_BUILD_REPORT.md`.
6. **Release Folders Organised:** All three Windows installers moved into `v0.1.0/Windows/`, `v0.2.0/Windows/`, and `v0.3.0/Windows/` with verified matching SHA-256 hashes. Empty `Linux/` and `macOS/` folders await CI artifacts.

## Manual Steps Remaining

1. Push the new commits on `master` to GitHub (`git push origin master`).
2. Enable **GitHub Pages → Source: GitHub Actions** in repository settings to deploy `website/`.
3. Trigger **Actions → Cross-Platform Release Builds** once each for `v0.1.0`, `v0.2.0`, and `v0.3.0` to produce Linux & macOS installers on native runners.
4. Install `gh` CLI (or use the Web UI) to publish releases and attach verified assets.
