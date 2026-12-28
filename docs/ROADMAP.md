# AuthorCraft Roadmap

| Field | Value |
| --- | --- |
| Version | 0.1.0 |
| Date | December 2026 |
| Owner | Ryan Roland Dabao |
| Status | v0.1.0 in progress; v0.2.0 and later are Planned |
| Related | [PRD.md](PRD.md), [MVP.md](MVP.md), [USER_STORIES.md](USER_STORIES.md), [SPRINTS.md](SPRINTS.md) |

This roadmap explains what AuthorCraft ships in each release, why the order matters, and what must be true before a release is called done. Anything after v0.1.0 is **Planned** and may change. Only [MVP.md](MVP.md) describes built behavior.

## 1. Release principles

1. **Workspace first.** Writing, saving, and exporting must be dependable before any AI feature arrives.
2. **Local first at every release.** New features keep the manuscript on the device by default. Network calls happen only for actions the author starts after configuring a provider.
3. **One theme per release.** Each version has a single headline capability, so a solo developer can finish, test, and document it.
4. **Exit criteria before scope.** A release ships when its exit criteria pass, not when every idea in the theme is built. Deferred ideas move to the next version or to the parking lot.
5. **Quality gates stay on.** No release ships with `pnpm check` failing or with Rust checks failing.
6. **Tell the truth in the UI.** Planned features appear as clear placeholders, never as enabled controls that do nothing.

## 2. Timeline at a glance

| Version | Theme | Status | Indicative target | Headline outcome |
| --- | --- | --- | --- | --- |
| v0.1.0 | Writing workspace | In progress (workspace Done) | January 2027 | Create, write, autosave, and export Markdown |
| v0.2.0 | AI assistant | Planned | April 2027 | Bring-your-own-key chapter drafting with streaming |
| v0.3.0 | Publishing export | Planned | June 2027 | DOCX, EPUB, PDF, and cover export |
| v0.4.0 | Book bible and notes | Planned | July 2027 | Notes, characters, places, and continuity context |
| v1.0.0 | Release | Planned | September 2027 | SQLite storage, signed installers, auto-update, accessibility audit |

Targets assume two-week sprints at part-time solo capacity, as described in [SPRINTS.md](SPRINTS.md). They are planning estimates, not commitments. A slipped target moves the date, not the exit criteria.

## 3. v0.1.0: Writing workspace

**Status:** Current, in progress. The workspace scope is implemented; release tasks remain. Details are in [MVP.md](MVP.md).

**Goal:** An author can start a book, write chapters in a focused editor, trust that every change saves to the device, and export clean Markdown.

**Done in the working tree**

- Library stored in local storage under `authorcraft.library.v1` behind `BookRepository`, with in-memory and local storage adapters.
- Create, list, and select books. Inline book title rename in the top bar.
- Outline list and "Add chapter" with default title "Untitled chapter" and sequential positions.
- Chapter editor with title and prose, saved on every change through a sequential queue.
- Status bar with "Saving" and "Saved to this device", plus chapter and book word counts.
- Markdown export dialog with preview, `.md` download, and copy to clipboard, with recovery notices.
- Assistant pane placeholder reading "AI help arrives in v0.2".
- Five-layer SOLID codebase, generated design tokens, lint, style lint, formatting, 63 passing Vitest tests across 8 files, Playwright smoke test, Rust `app_info` command.
- AI groundwork present but not wired: `AiProvider`, OpenAI-compatible adapter, `SuggestChapterDraft` with `buildChapterPrompt`. No UI and no key storage.
- Delivery and security setup in the repository: CI workflow at `.github/workflows/ci.yml` (web, rust, and voice jobs), voice check script at `scripts/check-voice.mjs`, gitleaks secret scan workflow with `.gitleaks.toml`, Dependabot config, `SECURITY.md`, and this product docs set. Hosted workflow runs are not observed from this snapshot.

**Remaining for the v0.1.0 release (Planned tasks, not new features)**

- Confirm `pnpm test:coverage`, `pnpm test:e2e`, and Rust checks pass on the release commit.
- Confirm the hosted CI and security workflow runs are green for the release commit.
- Verify version 0.1.0 across `package.json`, `Cargo.toml`, and `tauri.conf.json`.
- Publish release notes that state the known limitations: no delete or reorder UI, local storage only, Markdown only, AI placeholder only.

**Exit criteria**

- Every Done requirement in the v0.1.0 scope has passing tests.
- `pnpm check` is green.
- Release notes list what is not included.
- Known limitations match the behavior in the build.

**Explicitly deferred past v0.1.0**

- Delete book and delete chapter UI.
- Chapter reordering.
- Book metadata editing beyond the title, and chapter status or summary UI.
- Reading time display.
- Everything marked Planned below.

## 4. v0.2.0: AI assistant

**Status:** Planned. Nothing in this section is built beyond the unwired groundwork listed in [MVP.md](MVP.md).

**Goal:** An author can connect their own AI provider, ask for help on the open chapter, watch the draft stream in, and decide whether to insert it. The manuscript text goes only to the provider the author chose.

**Planned scope**

| Area | Planned capability |
| --- | --- |
| Providers | OpenAI, Anthropic, Google, OpenRouter, and Ollama or another local OpenAI-compatible endpoint |
| Credentials | Bring your own key. Keys stored in the operating system keychain, never in local storage, source control, or logs |
| Settings UI | Add, test, rename, and remove provider configurations. Choose an active provider and model. Show clearly when no provider is configured |
| Book-context prompts | Use the existing `buildChapterPrompt` approach: book metadata, outline, current chapter, last 6000 characters of prose, optional author instruction |
| Drafting | Request a chapter draft from the Assistant pane. Show the result for review. Insert only when the author chooses |
| Streaming | Stream text into the Assistant pane as it arrives, with a visible in-progress state and a way to stop |
| Local models | Work with Ollama or compatible local servers without an API key |
| Errors | Readable messages for missing keys, rejected requests with HTTP status, rate limits, empty responses, and unreachable local servers, each with a next step |

**Groundwork that already exists**

- `src/ports/ai-provider.ts` defines the provider-neutral request and response.
- `src/infra/ai/openai-compatible-provider.ts` implements `/chat/completions` calls with an injectable fetch and tested error handling.
- `src/usecases/suggest-chapter-draft.ts` builds the prompt and returns a draft without saving it.

**Exit criteria**

- At least one hosted provider and one local provider work end to end in the desktop app.
- No API key is written to local storage, a project file, or application logs.
- A failed request never modifies chapter text.
- Inserting a draft is always a separate, explicit action, and the inserted text saves through the existing save queue afterward.
- Provider and model are visible in the Assistant pane whenever a request is made.
- Tests cover each adapter, key handling boundaries, streaming assembly, and error notices.

**Risks and notes**

- Provider APIs differ in authentication and streaming formats. Anthropic and Google need native adapters; OpenAI, OpenRouter, and Ollama can share the OpenAI-compatible adapter where their APIs allow it.
- Streaming requires extending `AiProvider` or adding a sibling streaming port. The extension is planned, not designed in detail.
- Book context costs tokens. The prompt builder already caps existing chapter text at 6000 characters; the UI should state what is sent.

## 5. v0.3.0: Publishing export

**Status:** Planned.

**Goal:** The author can turn a finished book into files that readers, editors, and publishing platforms accept.

**Planned scope**

- DOCX export with a clean heading hierarchy, chapter breaks, and book metadata.
- EPUB export with a valid package, navigation, and reading-order chapters.
- PDF export with consistent typography and page layout.
- Cover export or cover attachment, using a simple template that fits the AuthorCraft design tokens.
- Export options kept small and predictable. Presets are allowed; a full layout editor is not part of this version.

**Exit criteria**

- Each format passes an automated structure check and opens correctly in at least two common readers or editors.
- Exported files use the book title, subtitle, author, and description once those fields have an editing UI.
- Unsupported or failed exports show a readable notice and leave the manuscript untouched.
- Existing Markdown export remains unchanged.

**Dependencies**

- Book metadata editing UI. Chapter labels and front matter decisions.
- A decision on how chapter status affects export (for example, whether done chapters differ from drafts).

## 6. v0.4.0: Book bible and notes

**Status:** Planned.

**Goal:** The author can keep the facts of the book in one place and have planned AI help respect them.

**Planned scope**

- Notes attached to a book and optionally to a chapter.
- Structured entries for characters and places, with descriptions and aliases.
- A book bible view that collects notes, characters, and places for quick reference while writing.
- Continuity context: selected bible entries can be included in AI prompts alongside the outline and chapter text, with a clear indicator of what is included.
- Local storage of all bible data through a repository port, so it moves to SQLite in v1.0.0 with the rest of the library.

**Exit criteria**

- Notes, characters, and places can be created, edited, and removed.
- Bible data survives reload and relaunch.
- AI prompts can include chosen bible entries, and the Assistant pane shows which entries were sent.
- Existing library data remains readable.

## 7. v1.0.0: Release

**Status:** Planned.

**Goal:** AuthorCraft is a dependable desktop application that is easy to install, update, and use with assistive technology, with storage that fits years of writing.

**Planned scope**

- SQLite storage behind the existing `BookRepository` port, replacing browser local storage as the primary store.
- Migration from `authorcraft.library.v1` local storage with a backup step and a clear result message.
- Signed installers for supported desktop platforms.
- Auto-update with a visible version and a manual "check for updates" action.
- Accessibility audit and fixes across the workspace, settings, assistant, export, and book bible.
- Polish pass on keyboard flows, focus order, empty states, and error copy.
- Documentation and release notes for version 1.0.0.

**Exit criteria**

- A new install stores books in SQLite, and an upgrade from v0.4.0 migrates existing local storage books without loss.
- Installers are signed and pass a clean install test on each supported platform.
- Auto-update works from the previous release to the new one.
- Accessibility audit findings are fixed or listed with owners and severity.
- Full test suite, e2e flows, and Rust checks pass on release artifacts.

## 8. Cross-cutting tracks

These tracks run through every release. They are not separate versions.

| Track | v0.1.0 | v0.2.0 | v0.3.0 | v0.4.0 | v1.0.0 |
| --- | --- | --- | --- | --- | --- |
| Quality | `pnpm check` green; e2e smoke; CI workflow defined | Adapter contract tests; streaming tests | Export structure tests; reader checks | Bible repository tests | Full regression and install tests |
| Security | No network calls; no secrets collected; gitleaks config, secret scan workflow, Dependabot, `SECURITY.md` | OS keychain; request boundaries tested | File-write boundaries reviewed | Bible data stored locally | Signed builds; dependency review |
| Voice and docs | Voice check script; docs set | Provider setup and privacy copy | Export help copy | Bible guidance copy | Full help and troubleshooting docs |
| Accessibility | Baseline semantics | Keyboard and focus for settings and assistant | Export option labelling | Bible navigation | Full audit and fixes |
| Release hygiene | Changelog, version bump, tag | Same, plus migration notes | Same | Same | Signed artifacts, update feed |

## 9. Parking lot (not planned)

These ideas are deliberately outside the roadmap. They can be reconsidered after v1.0.0:

- AuthorCraft accounts, cloud sync, or hosted storage.
- Real-time collaboration.
- Subscription billing or resold model access.
- Web publishing, store distribution, or print-on-demand.
- Mobile apps.
- Unscheduled workspace follow-ups: delete book and chapter UI, chapter reordering, book metadata editing, chapter status and summary editing, reading time in the status bar. These are likely candidates for a v0.2.0 or v0.3.0 companion release if capacity allows, but they are not committed.

## 10. How this roadmap changes

1. A change to a committed release scope is recorded here with the date and reason.
2. A slipped item moves to the parking lot or the next version and is named in release notes.
3. Planned features become Done only when the code, tests, and docs exist. Marking a roadmap row as done requires the same evidence as [MVP.md](MVP.md).
4. Scope for the next sprint is pulled from this document into [SPRINTS.md](SPRINTS.md) one sprint at a time.

## 11. Change log

| Date | Change |
| --- | --- |
| December 2026 | Initial roadmap for v0.1.0 through v1.0.0, aligned with the v0.1.0 MVP. |
