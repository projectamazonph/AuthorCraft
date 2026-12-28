# Session Handover

Current state and next steps for whoever picks up the repository, human or AI. Update this at the end of every non-trivial session.

## Last updated

2026-12-28, after the dependency update triage and a green hosted CI run on main.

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
- Playwright smoke test passes locally (`CI=true pnpm exec playwright test`, 1 test) and runs in the CI web job.
- Hosted CI run `52386753709` on main passed in the web, rust, and voice jobs. The gitleaks scan passed on the same commit.
- Dependencies are current after the Dependabot triage: eslint-plugin-jsdoc 65.10.1, globals 17.15.1, @fontsource/jetbrains-mono 6.0.0, @fontsource/space-grotesk 6.0.0, eslint-plugin-react-refresh 0.5.8. No pull requests are open.
- Rust checks: see [docs/BUILD_LOG.md](docs/BUILD_LOG.md) for the latest result of `cargo test`.

## Open items for the next session

1. Add delete and reorder actions for books and chapters, with tests.
2. Start v0.2: provider settings use case, secure key storage through a Rust keychain command, and the assistant pane wired to `SuggestChapterDraft`.
3. Add streaming responses through a port suited to Tauri events.
4. Consider replacing local storage with SQLite behind the existing `BookRepository` port.

## Do not break

- Layer boundaries. `usecases` and `domain` never import `infra` or `app`.
- Design lock-ins in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).
- Voice rules in [VOICE_GUIDE.md](VOICE_GUIDE.md).
- `.ijfw/` and `ijfw/` stay untracked.
