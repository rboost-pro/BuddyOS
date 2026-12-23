# BuddyOS Future Roadmap

Lightweight enhancements deferred beyond `v0.2.0` to keep this release focused and stable:

- **Fish Audio long-reply TTS tiering UI** (`fishLongModel`, `fishLongAfter`, `fishLongApp`) — deferred until backend runtime wiring is added and verified.
- **Voice diagnostics panel card** — live display of mic device, wake phrase, and clap detector status in the panel.
- **Model status badge & workspace quick switcher** — faster switching without navigating into sub-pages.
- **Background task centre & permission history** — compact view of recent approved/rejected actions and running jobs.
- **Resource monitor** — optional BuddyOS CPU/RAM readout inside Diagnostics/Home.
- **Upstream dependency evaluation branch** — evaluate `@kenkaiiii/gg-*` `8.3.0` (`gg-engine`), `parakeet-rs` `0.4.4`, and `@anthropic-ai/claude-agent-sdk` `0.3.337` in an isolated branch with full regression testing.
