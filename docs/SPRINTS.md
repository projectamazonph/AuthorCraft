# AuthorCraft Sprint Plan

| Field | Value |
| --- | --- |
| Version | 0.1.0 |
| Date | December 2026 |
| Owner | Ryan Roland Dabao |
| Status | Sprint 6 (v0.1.0 release readiness) in progress; Sprints 7 to 19 Planned |
| Related | [ROADMAP.md](ROADMAP.md), [MVP.md](MVP.md), [USER_STORIES.md](USER_STORIES.md) |

## 1. Planning assumptions

- **Team:** one developer (solo), working part time on AuthorCraft alongside other commitments.
- **Cadence:** two-week sprints. Capacity is about 10 to 12 focused hours per week, or 20 to 24 hours per sprint.
- **Commitment cap:** no more than about 70 percent of capacity (14 to 17 hours) is planned. The rest absorbs reviews, docs, bugs, and life.
- **One risky item per sprint.** Anything uncertain (OS keychain, streaming, SQLite migration, signing) gets its own clear slot.
- **Working software first.** Every sprint ends with `pnpm check` green and, when Rust changed, `cargo fmt --check`, `cargo clippy -- -D warnings`, and `cargo test` green.
- **Buffers:** up to one week between release sprints for slippage. A slipped task moves to the next sprint; the exit criteria do not shrink.

The v0.1.0 sprints below are a retrospective reconstruction of the delivered scope, not a dated record. They show how the existing code maps to sprints. Sprints 7 and later are **Planned**.

## 2. Definition of Done

A task is done when all of these are true:

1. Code sits in the correct layer, and dependencies point inward.
2. Every public export has a TSDoc comment with a description, `@param`, and `@returns`.
3. Tests cover the new behavior (unit, component, or e2e as fits), and `pnpm check` passes.
4. Rust checks pass if Rust code changed.
5. Component CSS uses token variables only; new tokens are added to `tokens/authorcraft.tokens.json` and generated with `pnpm tokens:build`.
6. User-facing copy states the consequence and next action, with no em dashes, banned phrases, or blame.
7. `CHANGELOG.md` is updated under Unreleased, and affected docs are updated.
8. Nothing is marked Done unless it exists and is tested. Plans stay labeled Planned.

## 3. Sprint overview

| Sprint | Theme | Release | Status | Indicative window |
| --- | --- | --- | --- | --- |
| 0 | Foundations and tooling | v0.1.0 | Done | Before Sprint 1 |
| 1 | Domain, ports, and persistence | v0.1.0 | Done | Before Sprint 2 |
| 2 | Workspace shell and library | v0.1.0 | Done | Before Sprint 3 |
| 3 | Outline, editor, autosave, counts | v0.1.0 | Done | Before Sprint 4 |
| 4 | Markdown export and assistant placeholder | v0.1.0 | Done | Before Sprint 5 |
| 5 | AI groundwork, e2e smoke, accessibility baseline | v0.1.0 | Done | Before Sprint 6 |
| 6 | v0.1.0 release readiness | v0.1.0 | In progress | January 2027 |
| 7 | Provider settings and keychain | v0.2.0 | Planned | February 2027 |
| 8 | Provider adapters and local models | v0.2.0 | Planned | February to March 2027 |
| 9 | Assistant pane, drafts, and insertion | v0.2.0 | Planned | March 2027 |
| 10 | Streaming, recovery, v0.2.0 release | v0.2.0 | Planned | April 2027 |
| 11 | Book details, format picker, DOCX | v0.3.0 | Planned | April to May 2027 |
| 12 | EPUB and PDF | v0.3.0 | Planned | May 2027 |
| 13 | Cover, validation, v0.3.0 release | v0.3.0 | Planned | June 2027 |
| 14 | Book bible data model and UI | v0.4.0 | Planned | June 2027 |
| 15 | Continuity context, v0.4.0 release | v0.4.0 | Planned | July 2027 |
| 16 | SQLite repository and migration | v1.0.0 | Planned | August 2027 |
| 17 | Signed installers and auto-update | v1.0.0 | Planned | August 2027 |
| 18 | Accessibility audit and polish | v1.0.0 | Planned | September 2027 |
| 19 | Stabilization and v1.0.0 release | v1.0.0 | Planned | September 2027 |

## 4. v0.1.0 sprints (reconstructed, Done)

### Sprint 0: Foundations and tooling (Done)

Delivered: pnpm workspace with React 19, TypeScript, Vite 8; Tauri 2 shell with `app_info` command, opener plugin, window 1280x800 and minimum 960x640, strict CSP; design tokens in `tokens/authorcraft.tokens.json` built by `scripts/build-tokens.mjs` (Style Dictionary v5) into `src/styles/tokens.css`; Space Grotesk and JetBrains Mono via `@fontsource`; ESLint 9 with `eslint-plugin-jsdoc` and the local `no-ai-slop` plugin; Stylelint 16; Prettier 3; Vitest and Playwright configuration.

### Sprint 1: Domain, ports, and persistence (Done)

Delivered: `Book`, `Chapter`, `ChapterStatus`, and pure domain functions in `src/domain/entities/book.ts`; `DomainError`; `countWords`, `countBookWords`, `estimateReadingMinutes`; `BookRepository`, `AiProvider`, `BookExporter` ports; `InMemoryBookRepository` and `LocalStorageBookRepository` (key `authorcraft.library.v1`); `createContainer` and `resolveBookRepository`; unit tests for domain, word count, and repositories.

### Sprint 2: Workspace shell and library (Done)

Delivered: `App.tsx` shell with top bar, Library and Outline sidebar, editor pane, Assistant pane, status bar; "New book", book list with chapter counts, book selection, inline "Book title" rename committing on blur or Enter with blank restore; `Button` and `EmptyState`; component tests for create, load, and switch flows.

### Sprint 3: Outline, editor, autosave, counts (Done)

Delivered: `AddChapter` and `SaveChapter` use cases; outline with sequential positions and two-digit indexes; chapter title input and prose textarea; sequential save queue in `App.tsx`; "Saving" and "Saved to this device" status; live chapter and book word counts; blank chapter title restore; component tests for editing, persistence across remount, and title restore.

### Sprint 4: Markdown export and assistant placeholder (Done)

Delivered: `MarkdownBookExporter`, `ExportBook` with `slugify`; export dialog with filename, preview, "Download .md" (Blob), and "Copy markdown" (clipboard); success and failure notices; Escape and Close handling; assistant placeholder ("v0.2" pill, "AI help arrives in v0.2"); component tests for export, clipboard failure, and download failure.

### Sprint 5: AI groundwork, e2e smoke, accessibility baseline (Done)

Delivered: `AiProvider` port, `OpenAiCompatibleProvider` with injected fetch and readable errors, `buildChapterPrompt` and `SuggestChapterDraft` (no UI), container `aiProvider` option; unit tests for provider and use cases; Playwright smoke test for create, write, reload, and export preview; labelled controls, `aria-current`, `aria-live`, and dialog semantics. Suite at 63 passing Vitest tests across 8 files. No AI code is wired to the UI.

## 5. Sprint 6: v0.1.0 release readiness (in progress)

**Goal:** Finish the release tasks around the Done workspace scope without adding features.

| Deliverable | Status | Evidence or next action |
| --- | --- | --- |
| Workspace scope implemented and tested | Done | See [MVP.md](MVP.md), section 2 |
| 63 Vitest tests passing across 8 files; `pnpm check` green | Done | `pnpm check` |
| Playwright smoke test and Rust `app_info` test present | Done | `tests/e2e/smoke.spec.ts`, `src-tauri/src/lib.rs` |
| Product docs set: PRD, MVP, Roadmap, User stories, User journeys, Sprints | Done | `docs/` |
| Confirm `pnpm test:coverage`, `pnpm test:e2e`, and Rust checks on the release commit | Planned | Run each command and record results |
| Wire CI workflow with web, rust, and voice jobs | Done | `.github/workflows/ci.yml`, `scripts/check-voice.mjs`; first run pending on GitHub |
| Add gitleaks config, Dependabot, `SECURITY.md` | Done | `.gitleaks.toml`, `.github/dependabot.yml`, `SECURITY.md` |
| Confirm CI is green on the release commit | Planned | Check the first workflow run |
| Verify version 0.1.0 in `package.json`, `Cargo.toml`, `tauri.conf.json`; tag release and publish notes | Planned | Release notes list known limitations |

**Exit criteria:** every row is Done, release notes are published, and the v0.1.0 tag exists.

## 6. v0.2.0: AI assistant (Sprints 7 to 10, Planned)

### Sprint 7: Provider settings and keychain (Planned)

**Goal:** An author can configure one provider and keep the key in the OS keychain.

- Deliverables: provider configuration model and validation; settings surface with fields per provider; Tauri command boundary for OS keychain read, write, and delete; connection test that sends a minimal request; non-secret preferences (active provider and model) stored separately from keys; tests with a fake keychain and fake fetch.
- Exit criteria: an OpenAI key can be saved, tested, replaced, and removed. A test confirms no key appears in local storage, logs, or serialized settings.
- Risk: keychain access on Windows and other platforms. Timebox the Tauri boundary and keep a mock adapter for tests.

### Sprint 8: Provider adapters and local models (Planned)

**Goal:** OpenAI, Anthropic, Google, OpenRouter, and Ollama or local OpenAI-compatible servers all work through `AiProvider`.

- Deliverables: native adapters for Anthropic and Google; configuration presets for OpenRouter and Ollama on top of the OpenAI-compatible adapter; shared adapter contract tests; error mapping for auth failures, rate limits, empty responses, and unreachable local servers.
- Exit criteria: every provider passes the contract tests, and at least one hosted provider and one local provider pass a manual smoke test in the desktop build.
- Risk: provider API differences. Build one adapter at a time, highest-use provider first.

### Sprint 9: Assistant pane, drafts, and insertion (Planned)

**Goal:** An author can request a draft from the open chapter, review it, and insert it.

- Deliverables: replace the placeholder with a real Assistant pane when a provider is configured; instruction field; request state; draft display; "Insert" and "Discard" actions; provider and model indicator; wired `SuggestChapterDraft`; not-configured empty state; component tests.
- Exit criteria: requesting a draft never changes chapter text; inserting saves through the existing queue and updates word counts; a missing provider shows a clear setup path.

### Sprint 10: Streaming, recovery, v0.2.0 release (Planned)

**Goal:** Drafts stream, errors are recoverable, and v0.2.0 ships.

- Deliverables: streaming extension to the AI port and adapters; stop control; partial-draft retention; rate-limit and timeout copy; e2e coverage for the configured path using a local stub provider; privacy notes stating what text is sent; changelog and docs; release 0.2.0.
- Exit criteria: stop and error paths leave chapter text unchanged; provider and model are always visible during requests; `pnpm check`, e2e, and Rust checks pass; release notes published.
- Risk: streaming formats differ per provider. Ship streaming for OpenAI-compatible and local providers first, then Anthropic and Google within the same sprint if time allows, otherwise move the remainder to a buffer week before release.

## 7. v0.3.0: Publishing export (Sprints 11 to 13, Planned)

### Sprint 11: Book details, format picker, DOCX (Planned)

**Goal:** Complete book metadata is editable, and DOCX export works.

- Deliverables: UI for subtitle, author, and description using `UpdateBookDetails` (also satisfies US-116); export dialog format picker; DOCX exporter behind `BookExporter`; structure tests.
- Exit criteria: edited metadata appears in DOCX and Markdown; DOCX opens correctly in at least two common editors.

### Sprint 12: EPUB and PDF (Planned)

**Goal:** Add the two remaining publishing formats.

- Deliverables: EPUB exporter with navigation and reading order; PDF exporter with stable typography; automated package and structure checks; fixture books for long titles, many chapters, and empty chapters.
- Exit criteria: EPUB passes an epubcheck-style validation and opens in at least two readers; PDF opens in at least two readers with headings in order.

### Sprint 13: Cover, validation, v0.3.0 release (Planned)

**Goal:** Covers and a release the author can trust.

- Deliverables: cover creation or attachment and preview; cover inclusion in formats that support it; failure notices; manual reader matrix; changelog and docs; release 0.3.0.
- Exit criteria: export failure leaves the manuscript untouched; every format passes the reader matrix; release notes published.

## 8. v0.4.0: Book bible and notes (Sprints 14 to 15, Planned)

### Sprint 14: Book bible data model and UI (Planned)

**Goal:** Notes, characters, and places live with the book.

- Deliverables: domain entities and validation; a repository port with local storage adapter and in-memory test adapter; book bible view; create, edit, and delete flows; tests.
- Exit criteria: entries survive reload; deleting an entry touches no chapter text; the library storage format stays readable by v0.3.0 or migrates on load.

### Sprint 15: Continuity context and v0.4.0 release (Planned)

**Goal:** Chosen bible entries can inform AI drafts, and v0.4.0 ships.

- Deliverables: entry selection in the Assistant pane; prompt extension that includes selected entries; visible list of included entries before sending; component tests; docs and release 0.4.0.
- Exit criteria: only selected entries are sent; requests with no selection match v0.2.0 prompts; release gates pass.

## 9. v1.0.0: Release (Sprints 16 to 19, Planned)

### Sprint 16: SQLite repository and migration (Planned)

**Goal:** Books and bible data live in SQLite with a safe migration.

- Deliverables: a SQLite-backed `BookRepository` behind the existing port; shared repository contract tests run against every adapter; one-time migration from `authorcraft.library.v1` with backup and result reporting; rollback on failure.
- Exit criteria: a seeded v0.4.0 library migrates without loss; failed migration leaves local storage untouched; corrupt input shows a recovery path.

### Sprint 17: Signed installers and auto-update (Planned)

**Goal:** Trustworthy installs and updates.

- Deliverables: release build pipeline for supported desktop platforms; signed installers; auto-update feed and in-app version display; update and rollback test.
- Exit criteria: clean install on each supported platform passes; update from the prior release succeeds; no signing secrets live in the repository.

### Sprint 18: Accessibility audit and polish (Planned)

**Goal:** Every workflow works with a keyboard and screen reader.

- Deliverables: audit of library, outline, editor, assistant, export, settings, and bible; fixes for names, focus order, dialog focus containment, contrast, and status announcements; polish on empty states, error copy, and keyboard shortcuts.
- Exit criteria: findings are fixed or recorded with severity; manual keyboard walkthrough of J1 to J8 passes.

### Sprint 19: Stabilization and v1.0.0 release (Planned)

**Goal:** Ship version 1.0.0.

- Deliverables: full regression of unit, component, e2e, and Rust suites; migration rehearsal from v0.4.0; documentation and troubleshooting guide; release notes; v1.0.0 tag and artifacts.
- Exit criteria: all v1.0.0 roadmap exit criteria pass; known issues are documented; release published.

## 10. Solo developer safeguards

1. **Keep each sprint to one theme.** If a sprint fills up, move the last deliverable to the next sprint instead of cutting tests.
2. **Reserve the last day for verification.** Run `pnpm check`, e2e, and Rust checks, update the changelog, and write the next sprint's first task.
3. **Use a buffer week before each release sprint when possible.** Use it for slip, documentation, or manual platform testing, not new scope.
4. **Ship small commits.** Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`, `ci:`), one concern per commit.
5. **Track plan versus actual.** Note slipped deliverables in the sprint notes. If two sprints in a row slip by more than 30 percent, cut scope from the next release or move its target date.
6. **Do not start the next version before the current release is tagged.** Unfinished AI work must not leak into a v0.1.0 build.

## 11. Release checklist (every version)

- [ ] All planned scope for the release is Done or explicitly moved out with a note.
- [ ] `pnpm check`, `pnpm test:coverage`, `pnpm test:e2e`, and Rust checks pass.
- [ ] Version bumped consistently in `package.json`, `src-tauri/Cargo.toml`, and `src-tauri/tauri.conf.json`.
- [ ] `CHANGELOG.md` has a dated release section.
- [ ] Release notes list new behavior, fixes, and known limitations.
- [ ] Product docs match the build: Done items exist, Planned items are labeled Planned.
- [ ] No secrets, local tool folders, or build output are staged.
- [ ] Tag created and release artifacts attached where the release produces them.
