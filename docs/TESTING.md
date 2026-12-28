# Testing

How AuthorCraft is tested, what the current suite covers, and where the gaps are. Status: v0.1.0, December 2026. Related: [TDD_PROTOCOL.md](TDD_PROTOCOL.md), [CODE_REVIEW.md](CODE_REVIEW.md), [CICD.md](CICD.md).

## Current status

- The reported suite status is 63 tests passing across 8 files.
- The project reports `pnpm check` green at bootstrap.
- No live AI provider calls are made in any test. No real API keys are used anywhere.

## Stack and configuration

| Tool | Role | Configuration |
| --- | --- | --- |
| Vitest 4 | Unit and component test runner | `vite.config.ts` (`test` block) |
| Testing Library React 16 | Component rendering and queries | `tests/setup.ts`, `@testing-library/jest-dom/vitest` |
| user-event 14 | Realistic typing and clicks in component tests | Used directly in component tests |
| jsdom 27 | Browser environment for Vitest | `environment: 'jsdom'`, `css: false` |
| V8 coverage | Coverage reporting and thresholds | `@vitest/coverage-v8`, `text` and `html` reporters |
| Playwright 1.56 | End-to-end smoke against the production web build | `playwright.config.ts`, Chromium only |
| Cargo test | Rust unit tests in the Tauri crate | `src-tauri/src/lib.rs` inline test module |

Vitest includes `tests/unit/**/*.test.ts` and `tests/component/**/*.test.tsx`. It excludes `tests/e2e`. Coverage is collected from `src/domain`, `src/ports`, `src/usecases`, and `src/infra`, excluding `.d.ts` files, with thresholds of 85 percent lines, 85 percent functions, 80 percent branches, and 85 percent statements.

Playwright serves the production build on port 4173 with `node node_modules/vite/bin/vite.js preview --port 4173 --strictPort`, runs fully parallel, retries twice under `CI`, and records a trace on first retry. Each test is capped at 30 seconds and the whole run at 10 minutes. `pnpm test:e2e` builds first, then runs Playwright; CI builds in its own step and runs `pnpm exec playwright test`.

## Running tests

```bash
pnpm test              # Vitest run: unit and component tests
pnpm test:watch        # Vitest watch mode
pnpm test:coverage     # Vitest with V8 coverage thresholds
pnpm test:e2e          # Build, then Playwright smoke test against the production build
pnpm check             # typecheck, lint, lint:css, format:check, test, build

cd src-tauri
cargo test             # Rust unit tests
```

E2E requires Playwright's Chromium browser to be installed for your platform. Rust tests require the Tauri 2 system dependencies listed in [BUILD_SPEC.md](BUILD_SPEC.md).

## Test inventory

The reported suite total is 63 tests across 8 files. The table groups tests by area. Test files live under `tests/unit`, `tests/component`, and `tests/e2e`, with file names matching the unit under test.

| Area | What the tests verify |
| --- | --- |
| Domain entities | Book creation and normalization, blank title rejection, metadata patching, chapter append positions including gaps, chapter patches, timestamp bumps, missing chapter errors, ordering stability |
| Domain service | Empty and whitespace input, punctuation-only tokens, numbers and Unicode words, totals across chapters, reading time rounding |
| Use cases | Default titles, metadata trimming, list ordering, add chapter, save chapter, missing book and chapter errors, export filename slugging, unsupported formats, prompt construction, 6000-character context truncation, sparse book prompts, provider stub calls |
| Repositories | Both adapters save, list, get, remove; replacement by id; deep-copy isolation; custom storage key; corrupt or missing data returns empty; remove keeps other books |
| AI adapter | Request URL, method, auth header presence and omission, optional temperature and max tokens, normalized completion, HTTP error message, empty response error |
| Exporter | Format metadata, full front matter and divider, ordered chapters, omitted optional front matter, empty chapter bodies |
| Composition | Wiring with memory repository, injected repository and AI provider, Markdown export registration, repository resolution for explicit storage, null storage, and auto-detected `window.localStorage` |
| Workspace UI | Create book, add chapter, write, draft survives remount with the same container, seeded book and chapter switching, export dialog copy success and clipboard failure, Escape close, download failure notice, blank title restore, assistant placeholder |
| End to end | Create a book, write a chapter, and export Markdown in the built app (Playwright, `pnpm test:e2e`) |
| Rust command | `app_info_reports_product_name_and_version` checks the command returns the product name and crate version (`cargo test` in `src-tauri/`) |

## Coverage by area

| Area | Covered by unit tests | Notes |
| --- | --- | --- |
| Book and chapter invariants | Yes | Pure domain tests, fixed clocks and ids |
| Word count and reading time | Yes | Reading time is tested in the domain; UI shows word counts only |
| Repository contracts | Yes | In-memory and localStorage adapters |
| LocalStorage corruption tolerance | Partially | Covered for missing key, invalid JSON, and malformed entries in unit tests; quota errors on write are not simulated |
| Export pipeline | Yes | Markdown only; other formats tested through the unsupported-format error |
| AI provider adapter | Yes | OpenAI-compatible request and error paths with fake fetch |
| AI prompt building | Yes | Outline, sparse book, truncation, instruction |
| Container resolution | Yes | Explicit storage, null, auto-detection |
| Workspace UI | Yes | Core flows via Testing Library |
| Native shell | Minimal | One Rust unit test for `app_info`; no Tauri integration test |

## Known gaps

These are not hidden failures; they are untested surfaces or features that do not exist yet:

- No tests for delete or reorder UI because those controls are not implemented. Repository `remove` is tested.
- No tests for SQLite, DOCX, EPUB, PDF, streaming, settings UI, or keychain because none are built. Planned for later milestones.
- No live network tests against OpenAI, OpenRouter, Ollama, Anthropic, or Google. Contract tests use injected fetch only.
- No automated accessibility audit yet (planned for v1.0). Component tests rely on accessible roles and labels but do not run axe.
- No visual regression tests for tokens or layout.
- No automated test that `src/styles/tokens.css` matches `tokens/authorcraft.tokens.json`; the CI token drift step covers this.
- No Tauri end-to-end test launching the desktop binary. Playwright exercises the web build only.
- Voice rules are checked by `node scripts/check-voice.mjs` locally and in the CI voice job; ESLint enforces them in `src/`.

## Manual test checklist for releases

Run before tagging a release after `pnpm check` and `pnpm test:e2e` pass:

1. `pnpm tauri dev`: window opens at 1280x800, can be resized no smaller than 960x640.
2. Create a book, add two chapters, type in both, switch chapters, and confirm content persists after closing and reopening the app.
3. Rename the book inline: blur commits, Enter commits, blank restores the previous title.
4. Confirm the status bar switches between `Saving` and `Saved to this device` and that word counts update while typing.
5. Export Markdown: preview matches content, download saves a slugified `.md` file, Copy markdown works in the desktop webview.
6. Confirm the assistant pane shows the v0.2 placeholder and no network requests are made (check webview devtools network tab).
7. Confirm the app works with storage unavailable (falls back to session memory without crashing).

## Flake control

- Tests must not use real timers for waits. Prefer `findBy` queries over fixed sleeps.
- Playwright retries only under `CI`; investigate flakes rather than relying on retries.
- Keep Playwright `reuseExistingServer` behavior in mind: locally it may reuse a running preview server on port 4173, so restart a stale server if results look wrong.
- If a test fails intermittently, record it in [ERROR_LOG.md](ERROR_LOG.md) with the failing test name and root cause once found.

## Related documents

- [TDD_PROTOCOL.md](TDD_PROTOCOL.md) for how to write new tests.
- [BUILD_SPEC.md](BUILD_SPEC.md) for environment requirements.
- [CICD.md](CICD.md) for pipeline commands.
