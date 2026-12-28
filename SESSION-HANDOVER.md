# Session Handover

Current state and next steps for whoever picks up the repository, human or AI. Update this at the end of every non-trivial session.

## Last updated

2026-12-28, end of bootstrap session.

## Current state

- v0.1 writing workspace is implemented and green: library, outline, chapter editor with autosave, word counts, Markdown export, assistant placeholder.
- Architecture follows five layers with a composition container. All UI goes through use cases.
- Design tokens build from `tokens/authorcraft.tokens.json` to `src/styles/tokens.css`.
- Quality tooling is in place: `pnpm check` covers typecheck, lint, lint:css, format:check, tests, and build.
- AI adapter and `SuggestChapterDraft` exist behind ports and are tested with unit tests. No UI wiring and no key storage yet.
- Storage uses local storage under `authorcraft.library.v1`. SQLite is planned.

## Verified

- `pnpm test`: 63 tests across 8 files pass.
- `pnpm check`: passes.
- Playwright smoke test exists but has not been run locally; CI installs Chromium and runs it.
- Rust checks: see [docs/BUILD_LOG.md](docs/BUILD_LOG.md) for the latest result of `cargo test`.

## Open items for the next session

1. Add delete and reorder actions for books and chapters, with tests.
2. Start v0.2: provider settings use case, secure key storage through a Rust keychain command, and the assistant pane wired to `SuggestChapterDraft`.
3. Add streaming responses through a port suited to Tauri events.
4. Run the Playwright smoke test locally with `pnpm exec playwright install chromium` and `pnpm test:e2e`.
5. Consider replacing local storage with SQLite behind the existing `BookRepository` port.

## Do not break

- Layer boundaries. `usecases` and `domain` never import `infra` or `app`.
- Design lock-ins in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).
- Voice rules in [VOICE_GUIDE.md](VOICE_GUIDE.md).
- `.ijfw/` and `ijfw/` stay untracked.
