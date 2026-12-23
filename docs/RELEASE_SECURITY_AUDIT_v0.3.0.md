# BuddyOS v0.3.0 Security & Privacy Audit

**Date:** 2026-12-23

- **Secrets & credentials:** Zero real API keys, tokens, private keys, `.env`, or `secrets.json` tracked in working tree or bundled in `sidecar/dist/*.mjs` (**PASS**).
- **Personal data / paths:** Zero `C:\Users\rudra` paths in tracked files or sidecar bundles (**PASS**).
- **Model bundling:** Parakeet ~670 MB model remains external in `%USERPROFILE%\BuddyOS\Data\models` (**PASS**).
- **Proprietary SDK:** `@anthropic-ai/claude-agent-sdk` absent from `node_modules` and production bundles (**PASS**).
- **Updater:** Intentionally unconfigured (`createUpdaterArtifacts: false`, `pubkey: ""`, `endpoints: []`) (**PASS**).
- **Code signing:** Installer is `NotSigned` (expected; disclosed in release notes) (**WARNING**).
- **Historical cache:** Non-secret `ModuleAnalysisCache` exists only in pre-`f817042` Git history (**WARNING**).
