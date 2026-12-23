# BuddyOS GitHub Publication Report

**Date:** 2026-12-24  
**Repository:** `https://github.com/rboost-pro/BuddyOS`  
**Verified CI baseline:** `b0d580bc08d529f2806757f54f92dd7e65dc95e4` (CI Run `51417957564`: Windows, Linux, and Sidecar jobs all **SUCCESS**)

## Local Archive Verification (`C:\Users\rudra\Downloads\BuddyOS-Releases\`)

Every release folder contains `Windows/`, `Linux/`, `macOS/`, `RELEASE_NOTES.md`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md`, `SHA256SUMS.txt`, and `RELEASE_MANIFEST.md`.

| Version | File | Size (bytes) | Verified SHA-256 |
| --- | --- | --- | --- |
| `v0.1.0` | `Windows/BuddyOS_0.1.0_x64-setup.exe` | `52,571,407` | `301A2B189BCBF1D533FEA3832AF1A1CD54F6C467653355AE4535A622763D3EE8` |
| `v0.2.0` | `Windows/BuddyOS_0.2.0_x64-setup.exe` | `52,571,623` | `E6E54E2D9C5A2E01BDF3D4DB1AAF026F4D79A41C2C4FC6FDBA974D1FF9811A79` |
| `v0.3.0` | `Windows/BuddyOS_0.3.0_x64-setup.exe` | `51,477,989` | `487FDAED515B1F8E2EAC57C851F3AEDF1CE0FFCA34F6D479A3E6A74CFFB08C70` |

## Remote Actions Requiring Owner GitHub Auth (Not Executed Without `gh`/Token)

- **GitHub Pages:** `GET /repos/rboost-pro/BuddyOS/pages` returns `404 Not Found`. Enable **Settings → Pages → Build and deployment → Source → GitHub Actions**, then rerun `pages.yml`.
- **GitHub Releases:** `GET /repos/rboost-pro/BuddyOS/releases` returns `0` releases. Create releases for existing tags `v0.1.0`, `v0.2.0`, and `v0.3.0` and upload their verified `Windows/` installers, `SHA256SUMS.txt`, `RELEASE_NOTES.md`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md`, and `RELEASE_MANIFEST.md`.
- **Repository About & Topics:** Set description, website URL (`https://rboost-pro.github.io/BuddyOS/` once Pages is live), and topics listed in `README.md`.
- **Cross-Platform Builds:** Trigger **Actions → Cross-Platform Release Builds** for `v0.3.0`, `v0.2.0`, and `v0.1.0`.