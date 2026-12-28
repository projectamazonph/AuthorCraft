# Build Log

Dated record of build, verification, and documentation milestones for AuthorCraft. Newest entries go at the top. Related: [ERROR_LOG.md](ERROR_LOG.md), [TESTING.md](TESTING.md), [CICD.md](CICD.md), [BUILD_SPEC.md](BUILD_SPEC.md).

## Entry template

```markdown
## YYYY-MM-DD: Short title

- Version: x.y.z
- Scope: docs | code | config | ci | release
- Environment: OS, Node, pnpm, Rust (when relevant)

**Summary:** What changed and why.

**Verification:** Commands run and their results. State explicitly what was not run.

**Artifacts:** Files added or changed when useful to list.

**Follow-ups:** Planned work or open questions.
```

## Milestones at a glance

| Milestone | Theme | Status at 2026-12-28 |
| --- | --- | --- |
| v0.1 | Writing workspace: library, outline, editor, autosave, Markdown export | In progress; workspace works, polish and CI automation remain |
| v0.2 | AI assistant: bring-your-own-key providers, streaming, OS keychain | Not started; provider port, OpenAI-compatible adapter, and prompt builder exist in code |
| v0.3 | Publishing export: DOCX, EPUB, PDF, cover | Not started |
| v0.4 | Book bible and notes | Not started |
| v1.0 | SQLite storage, signed installers, auto-update, accessibility audit | Not started |

## How this log is maintained

- Add a new entry at the top after each meaningful build, verification pass, release, or documentation milestone. Do not rewrite older entries; correct them with a dated note if something was recorded wrong.
- Record commands actually run and their real results. If a check was skipped, say so and why.
- Use the same date as the commit or session. Dates use ISO format `YYYY-MM-DD`.
- Link to [ERROR_LOG.md](ERROR_LOG.md) entries when a build session resolved a defect.
- Keep user-facing release history in the changelog; keep engineering verification here.

## 2026-12-28: Dependency update triage and hosted CI result

- Version: 0.1.0
- Scope: ci, config, docs
- Environment: Windows, Node 22.23.2, pnpm 12.6.0

**Summary:** Recorded the hosted result for commit `49ea176`: run `52363342086` passed in the web, rust, and voice jobs, including the end-to-end smoke test. Dependabot then opened five npm pull requests whose web job failed at `pnpm/action-setup@v4` with the duplicate pnpm version message, because each branch still carried the workflow from before commit `9d78c7e`. Updating every branch onto `main` made all five pass. Three were merged: globals 17.15.1 (#21), @fontsource/jetbrains-mono 6.0.0 (#22), and eslint-plugin-jsdoc 65.10.1 (#24). The remaining two (#20, #23) conflicted with the lockfile after those merges, so the same bumps were applied on `main` and the pull requests were closed. See [ERROR_LOG.md](ERROR_LOG.md) (ERR-012).

**Verification:**

- Hosted run `52363342086` for `49ea176`: web quality gate 1m14s, rust quality gate 1m0s, voice check passed.
- Hosted runs `52384817915`, `52384826754`, `52384830942`, `52384838208`, and `52384844927` on the five updated branches: all passed.
- `pnpm install` and `pnpm check` on `main` after the last two bumps: passed (63 tests in 8 files, Vite build 255.51 kB JS and 47.43 kB CSS).

**Artifacts:** `package.json`, `pnpm-lock.yaml`, `docs/BUILD_LOG.md`, `docs/ERROR_LOG.md`.

**Follow-ups:** None open. Dependabot proposes the next weekly batch on its own.

## 2026-12-28: E2E smoke fix and CI hardening

- Version: 0.1.0
- Scope: ci, code, docs
- Environment: Windows, Node 22.23.2, pnpm 12.6.0, Playwright Chromium 161

**Summary:** Ran the Playwright smoke test locally for the first time and fixed what it found. The export dialog locator matched two buttons, so the test now uses `exact: true`. The hosted web job had stalled in the e2e step for more than 15 minutes, so `playwright.config.ts` now starts a single node preview process and sets per-test, global, and expect timeouts. `pnpm test:e2e` builds before running Playwright, the workflow runs `pnpm exec playwright test` after its own build step, and the web job sets `timeout-minutes: 25`. Updated [TESTING.md](TESTING.md), [CICD.md](CICD.md), [BUILD_SPEC.md](BUILD_SPEC.md), and [ERROR_LOG.md](ERROR_LOG.md) (ERR-010, ERR-011).

**Verification:**

- `CI=true pnpm exec playwright test`: 1 test passed. The run exited cleanly and port 4173 was free afterwards.
- `pnpm check`: passed after the changes.
- `node scripts/check-voice.mjs`: passed.

**Follow-ups:** Record the hosted CI result for this commit in a later entry.

## 2026-12-28: Bootstrap completion (config, CI, standards, Rust fix)

- Version: 0.1.0
- Scope: config, ci, docs, code
- Environment: Windows, Node 22.23.2, pnpm 12.6.0, Rust 1.99.0

**Summary:** Completed the repository bootstrap after the engineering docs entry below. Added the root working rules (`AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `BOOTSTRAP.md`, `OPERATING_GUIDELINES.md`, session handoff files), the root standards (`DESIGN_SYSTEM.md`, `DOCSTRING_STANDARD.md`, `VOICE_GUIDE.md`, `SECURITY.md`, `LICENSE`, `CHANGELOG.md`), repository config (`.gitignore` including `.ijfw/` and `ijfw/`, `.gitattributes`, `.env.example`, `.gitleaks.toml`, `.vale.ini` with the AuthorCraft style and vocabulary), the voice check script, and GitHub automation (`.github/workflows/ci.yml`, `.github/workflows/security.yml`, Dependabot, CODEOWNERS, issue templates, pull request template). Added `packageManager` and `engines` to `package.json`. Fixed a Rust compile error in `src-tauri/src/lib.rs` where a `pub` Tauri command produced duplicate `__cmd__app_info` macro names; the command is now private to the crate and still registered in `generate_handler!`.

**Supersedes the gaps noted in the entry below:** the CI workflows, voice check script, gitleaks config, Dependabot config, and root `SECURITY.md` now exist. `tokens/authorcraft.tokens.json` uses a plain hyphen in its description, not an em dash.

**Verification:**

- `pnpm test`: 63 tests across 8 files passed.
- `pnpm check`: typecheck, ESLint, Stylelint, Prettier check, tests, and Vite build passed.
- `node scripts/check-voice.mjs`: passed.
- `cargo fmt --manifest-path src-tauri/Cargo.toml --check`: passed.
- `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`: passed.
- `cargo test --manifest-path src-tauri/Cargo.toml`: 1 test passed (`app_info_reports_product_name_and_version`).
- Playwright e2e was not run locally; CI installs Chromium and runs it.
- GitHub Actions first hosted run (2026-12-28): Rust, voice, and secret scan jobs passed. The web job failed because `pnpm/action-setup` had both a `version` input and the `packageManager` field; the input was removed and actions were bumped to current majors in the same day.

**Follow-ups:** See [SESSION-HANDOVER.md](../SESSION-HANDOVER.md). Backlog issues #1 to #14 are open with milestones v0.1 through v1.0.

## 2026-12-28: Bootstrap engineering documentation

- Version: 0.1.0
- Scope: docs
- Environment: Windows, working directory `D:\Projects\AuthorCraft`

**Summary:** Created the engineering documentation set under `docs/` for the existing v0.1.0 codebase. No application code, tests, configuration, or scripts were modified, and no git commands were run. The set records what is built today and labels roadmap work as Planned throughout.

Documents written:

| Document | Purpose |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Five-layer structure, composition root, presentation layer, Tauri shell, built versus planned |
| [DECISIONS.md](DECISIONS.md) | 15 accepted ADRs covering storage, layering, AI deferral, tokens, voice linting, delete and reorder deferral, SQLite timing, and planned CI |
| [DATA_FLOW.md](DATA_FLOW.md) | Boot, library actions, autosave queue, word counts, export dialog, error notices, and the dormant AI suggestion flow |
| [INTEGRATION_MAP.md](INTEGRATION_MAP.md) | Built and planned integrations, trust boundaries, and data ownership |
| [API_SPECIFICATION.md](API_SPECIFICATION.md) | Domain functions, ports, use cases, error catalogue, container API, `app_info` command, built provider HTTP surface, and proposed future surfaces |
| [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) | Current localStorage v1 schema and Planned SQLite design |
| [SOLID_GUIDELINES.md](SOLID_GUIDELINES.md) | Layer import rules, SOLID practices, extension playbook, review smells |
| [TDD_PROTOCOL.md](TDD_PROTOCOL.md) | Red-green-refactor workflow by layer, determinism rules, coverage expectations |
| [TESTING.md](TESTING.md) | Current suite, configuration, commands, gaps, manual release checklist |
| [CODE_REVIEW.md](CODE_REVIEW.md) | Author checklist, review priorities, security and design review triggers |
| [SECURITY.md](SECURITY.md) | Current posture, limitations, and requirements for planned AI, export, and update features |
| [CICD.md](CICD.md) | Planned three-job CI workflow, planned security automation, release pipeline direction |
| [BUILD_SPEC.md](BUILD_SPEC.md) | Prerequisites, scripts, build configuration, outputs, troubleshooting |
| [ERROR_LOG.md](ERROR_LOG.md) | Entry template and nine resolved issues reconstructed from current code and tests |
| [BUILD_LOG.md](BUILD_LOG.md) | This log |

**Repository state at entry:**

- Workspace: library and outline sidebar, chapter editor with sequential autosave, inline book rename, chapter and book word counts, Markdown export dialog with preview, download, and copy, assistant pane placeholder reading "AI help arrives in v0.2".
- Persistence: `localStorage` under `authorcraft.library.v1` through `LocalStorageBookRepository`, with `InMemoryBookRepository` fallback.
- Domain: books, chapters, statuses, ordering, validation errors, word count, and reading time at 250 words per minute.
- AI code present and tested but not wired: `AiProvider`, `OpenAiCompatibleProvider`, `SuggestChapterDraft`, `buildChapterPrompt`. No UI, no key storage, no live call.
- Desktop shell: Tauri 2 with `app_info` command and opener plugin, 1280x800 window, minimum 960x640, strict CSP, identifier `com.authorcraft.app`.
- Not implemented: delete or reorder UI, SQLite, DOCX, EPUB, PDF, cover export, live AI, settings UI, secure key storage, signed installers, auto-update.

**Verification:** This was a documentation-only session. No tests or builds were executed in this session. The project brief for the session reports 63 passing tests across 8 files and `pnpm check` green. The documentation uses that reported figure and does not add test counts.

**Noted gaps discovered while documenting:**

- `.github/workflows/ci.yml`, `scripts/check-voice.mjs`, gitleaks configuration, Dependabot configuration, and a root `SECURITY.md` are referenced by plans and `AGENTS.md`, but none are present in the repository at this entry. They are documented as Planned in [CICD.md](CICD.md) and [SECURITY.md](SECURITY.md).
- `readingMinutes` is implemented in the domain but not displayed in the UI; documented as a planned UI addition.
- The token source file `tokens/authorcraft.tokens.json` has an em dash in its `$description` field. It is not user-facing copy; normalized when the token file is next edited.

**Follow-ups (Planned):**

1. Commit the planned `.github/workflows/ci.yml`, `scripts/check-voice.mjs`, gitleaks configuration, Dependabot configuration, and root `SECURITY.md`.
2. Begin v0.2: settings UI, OS keychain commands in Rust, provider selection, streaming, and wiring `SuggestChapterDraft` with explicit author review.
3. Add UI delete and reorder flows with confirmation and tests.
4. Move to SQLite in v1.0 with the migration described in [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md).
5. Decide whether reading time joins the status bar.

## Earlier entries

No earlier build log entries exist. History before 2026-12-28 is recorded in the repository's commit history and changelog, not here.
