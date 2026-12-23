# Third-party notices and provenance

BuddyOS is an independent derivative work based on **Roamies** (originally authored by Ken Kai, licensed under [AGPL-3.0](LICENSE)). BuddyOS preserves all upstream copyright notices, license obligations, and third-party attributions.

| Component | How it's used | License |
| --------- | ------------- | ------- |
| [Roamies](https://github.com/KenKaiii/Roamies) (upstream base) | Desktop shell, sidecar, voice & hands helpers, overlay | AGPL-3.0 |
| [Tauri](https://tauri.app) 2 (`tauri` 2.12.7, `tauri-build` 2.7.6) and plugins `tauri-plugin-single-instance`, `tauri-plugin-updater` | Desktop shell (`showcase/tauri/src-tauri/Cargo.toml`) | MIT OR Apache-2.0 |
| [Node.js](https://nodejs.org) v24.22.2 (including `node:sqlite`) | Bundled runtime for the sidecar (`showcase/tauri/sidecar/fetch-node.sh`) | MIT |
| [@kenkaiiii/gg-agent](https://github.com/KenKaiii/gg-framework), `gg-ai`, `gg-core`, `ggcoder` 5.109.0 | Agent framework, web tools (`ggcoder/web`), and MCP client (`ggcoder/mcp`) in the sidecar (authored by KenKaiii; patched at postinstall via `scripts/patch-ggcoder.mjs` to strip only the optional proprietary `@anthropic-ai/claude-agent-sdk`) | AGPL-3.0-only |
| [zod](https://zod.dev) 4.6.7 | Schema validation in the sidecar | MIT |
| [Doto](https://github.com/oliverlalan/Doto), [Martian Mono](https://github.com/evilmartians/mono) and [Readex Pro](https://github.com/ThomasJockin/readexpro) fonts | Text in the app | SIL Open Font License 1.1 (`showcase/onboarding/fonts/`) |
| [Natural Earth](https://www.naturalearthdata.com) 1:110m countries | Country outlines (`showcase/roamies/world.js`, `sidecar/countries.mjs`) | Public domain |
| [NVIDIA Parakeet TDT 0.6B v3](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3), [ONNX export by istupakov](https://huggingface.co/istupakov/parakeet-tdt-0.6b-v3-onnx) | Windows speech model, downloaded at setup, not bundled | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Microsoft Visual C++ runtime (`msvcp140.dll`, `msvcp140_1.dll`, `vcruntime140.dll`, `vcruntime140_1.dll`) | Installed beside the Windows helpers | Microsoft Visual Studio redistributable code terms |
| [parakeet-rs](https://github.com/altunenes/parakeet-rs) 0.4.3 | Runs the speech model in the Windows voice helper | MIT OR Apache-2.0 |
| [ONNX Runtime](https://onnxruntime.ai) 1.31.0 (Microsoft build, `onnxruntime.dll`) | Bundled on Windows/Linux for the voice helper | MIT, © Microsoft Corporation |

## Distribution Note

BuddyOS preserves KenKaiii's `@kenkaiiii/gg-agent` and `@kenkaiiii/ggcoder` (`AGPL-3.0-only`) while stripping **only** the optional proprietary `@anthropic-ai/claude-agent-sdk` at postinstall via `showcase/tauri/sidecar/scripts/patch-ggcoder.mjs`. Neither the proprietary SDK nor its platform binaries are bundled or distributed in the sidecar.

## Full Dependency Audit

Run in `showcase/tauri/sidecar`: `npm ls --all`
Run in `showcase/tauri/src-tauri` and `voice-win` / `hands-win`: `cargo tree`
