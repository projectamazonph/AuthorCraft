# AuthorCraft Product Requirements Document

| Field | Value |
| --- | --- |
| Product | AuthorCraft |
| Tagline | Write the book you keep meaning to write. |
| Version | 0.1.0 |
| Date | December 2026 |
| Status | Living document; reflects v0.1.0 as built and later releases as planned |
| Author | Ryan Roland Dabao |
| License | MIT |
| Repository | github.com/projectamazonph/AuthorCraft |

## 1. Summary

AuthorCraft is a local-first, AI-assisted ebook authoring desktop app for solo authors, coaches, and creators. The manuscript lives on the author's device. The workspace is focused: a library, an outline, a chapter editor, and one clear export action. AI help is opt-in. Planned releases connect to providers the author chooses, using the author's own API key.

Version 0.1.0 is the writing workspace. This document states the product requirements for v0.1.0 and the planned releases, and marks each requirement with its current status.

**Status legend**

- **Done**: implemented and tested in v0.1.0.
- **Done (library only)**: code exists and is tested, but no UI calls it yet.
- **Done (domain only)**: logic exists and is tested, but no UI displays it yet.
- **Planned**: not built. The target release is shown in parentheses.

## 2. Problem

Many solo authors, coaches, and creators have expertise and a book they intend to write, but general-purpose writing tools get in the way. A full word processor asks the author to manage formatting, files, and layout before the first chapter exists. Cloud writing tools ask for an account and upload the manuscript before the author has decided where it should live. AI writing tools often hide which model is used, where the text is sent, and who pays for it.

AuthorCraft addresses three problems:

1. **Starting is heavy.** The first screen should offer one action: create a book and start writing.
2. **Saving is uncertain.** Every edit should save to the author's device without a Save button, and the app should say plainly when a save is in progress or finished.
3. **AI help is opaque.** AI should be optional, use the author's own provider and key, work from the book's own outline and text, and never write into the manuscript without the author's review.

## 3. Target users

| Persona | Description | Primary job | Success looks like |
| --- | --- | --- | --- |
| Solo author | Writes fiction or nonfiction alone, often in short sessions | Turn an outline into finished chapter drafts | Opens the app, writes, and knows the work is saved locally |
| Coach or consultant | Packages a method or program into an ebook | Move from outline to a clean manuscript they can share | Chapters stay organized and export to a file they can send or publish |
| Creator or educator | Turns courses, talks, or newsletters into a book | Reuse existing material and draft missing sections | Quick chapter creation, plain Markdown export, optional AI drafts that match the outline |

These personas share three traits: they work alone, they value ownership of their files, and they do not want to configure a complicated tool.

## 4. Product principles

1. **Local first.** Manuscripts belong on the author's device. v0.1.0 reads and writes only to on-device storage. Network access for AI happens only in planned releases, only after the author configures a provider.
2. **Calm workspace.** One window, three panes, no dashboards, no streaks, no notifications. The interface uses the AuthorCraft design tokens and avoids decorative effects.
3. **The author stays in control.** Autosave keeps drafts safe, and planned AI features propose text that the author reviews before it enters the manuscript.
4. **Bring your own key.** Planned AI features use the author's provider account. AuthorCraft does not resell model access or require an AuthorCraft account.
5. **Plain output.** Exports are clean files without proprietary lock-in. Markdown ships in v0.1.0; DOCX, EPUB, and PDF are planned.
6. **Small, tested increments.** Each release is built behind ports and use cases, with tests and quality gates before release.

## 5. Scope at a glance

| Version | Theme | Headline scope | Status |
| --- | --- | --- | --- |
| v0.1.0 | Writing workspace | Library, outline, chapter editor, autosave, word counts, Markdown export, assistant placeholder | In progress; workspace Done, release tasks remaining |
| v0.2.0 | AI assistant | Bring-your-own-key providers, streaming drafts, OS keychain storage, book-context prompts | Planned |
| v0.3.0 | Publishing export | DOCX, EPUB, PDF, and cover export | Planned |
| v0.4.0 | Book bible | Notes, characters, places, and continuity context | Planned |
| v1.0.0 | Release | SQLite storage, signed installers, auto-update, accessibility audit, polish | Planned |

See [ROADMAP.md](ROADMAP.md) for sequencing and exit criteria. See [MVP.md](MVP.md) for the exact v0.1.0 boundary.

## 6. Functional requirements

### 6.1 Library and book details

| ID | Requirement | Status | Notes |
| --- | --- | --- | --- |
| FR-LIB-01 | The author can create a book with one action. | Done | "New book" creates a book titled "Untitled book", saves it, and opens it. |
| FR-LIB-02 | The library is stored on the author's device and restored on launch. | Done | Stored as JSON in browser local storage under `authorcraft.library.v1` through the `BookRepository` port. |
| FR-LIB-03 | The library lists books with title and chapter count, most recently updated first. | Done | The first book in the list opens automatically on launch. |
| FR-LIB-04 | The author can switch between books. | Done | Selecting a book opens its first chapter, or the "Start the first chapter" empty state. |
| FR-LIB-05 | The author can rename a book from the top bar. | Done | Commits on blur or Enter. Leading and trailing spaces are trimmed. A blank value restores the saved title. |
| FR-LIB-06 | The author can edit subtitle, author, and description. | Planned (not scheduled) | The domain and `UpdateBookDetails` use case accept these fields. v0.1.0 UI exposes the title only. |
| FR-LIB-07 | The author can delete a book. | Planned (not scheduled) | `BookRepository.remove` exists and both adapters implement it. No UI calls it. |
| FR-LIB-08 | The library falls back to memory when browser storage is unavailable. | Done | `resolveBookRepository` returns `InMemoryBookRepository` when storage cannot be reached. Such a session does not survive a reload. |

### 6.2 Outline

| ID | Requirement | Status | Notes |
| --- | --- | --- | --- |
| FR-OUT-01 | The author can add a chapter to the active book. | Done | Default title is "Untitled chapter". Each chapter receives the next sequential position and opens in the editor. |
| FR-OUT-02 | The outline lists chapters in reading order with an index. | Done | Chapters are sorted by `position`, then title as a tie-breaker, and shown with two-digit indexes such as 01. |
| FR-OUT-03 | The author can open any chapter from the outline. | Done | The selected chapter loads into the editor and is marked with `aria-current`. |
| FR-OUT-04 | The author can reorder chapters. | Planned (not scheduled) | Outline order is fixed by creation order in v0.1.0. |
| FR-OUT-05 | The author can delete a chapter. | Planned (not scheduled) | Not available in v0.1.0 UI. |
| FR-OUT-06 | The author can set chapter status (draft, revising, done) and a summary. | Planned (not scheduled) | Fields exist on the `Chapter` entity and in `SaveChapter`. No UI exposes them. |

### 6.3 Chapter editor and autosave

| ID | Requirement | Status | Notes |
| --- | --- | --- | --- |
| FR-ED-01 | The author can edit a chapter title and body text. | Done | A single-line title input and a plain-text textarea. |
| FR-ED-02 | Every change saves automatically to the local repository. | Done | Each change is appended to a sequential save queue, so rapid edits persist in order. |
| FR-ED-03 | The app shows save state. | Done | The status bar shows "Saving" and then "Saved to this device" in an `aria-live="polite"` region. |
| FR-ED-04 | A chapter title cannot be saved blank. | Done | Blank title edits are not persisted. Leaving the field restores the previous saved title. |
| FR-ED-05 | The author sees a live word count for the open chapter and for the whole book. | Done | Status bar shows "N words in chapter" and "N words in book", with singular "word" for one. |
| FR-ED-06 | The domain estimates reading time from word count. | Done (domain only) | `estimateReadingMinutes` uses 250 words per minute, rounds up, returns 0 for 0 words, and a minimum of 1 minute otherwise. Not shown in the UI. |
| FR-ED-07 | Save or load failures show a readable message. | Done | The app displays the error message from the use case or domain error, or a plain fallback sentence, in a dismissible notice. |

### 6.4 Export

| ID | Requirement | Status | Notes |
| --- | --- | --- | --- |
| FR-EXP-01 | The author can preview the book as Markdown before saving. | Done | The "Export" button opens an "Export manuscript" dialog with the filename and full preview. |
| FR-EXP-02 | The Markdown filename is derived from the book title. | Done | Lowercase, diacritics removed, non-alphanumeric runs replaced with hyphens, `.md` extension, fallback `untitled-book.md`. |
| FR-EXP-03 | The Markdown output has a predictable structure. | Done | `# Title`, optional subtitle and author lines, optional description, `---`, then `## Chapter title` and body for each chapter in outline order, ending with a newline. |
| FR-EXP-04 | The author can download the Markdown file. | Done | "Download .md" uses a Blob download and shows "Downloaded <filename>." If the runtime blocks downloads, a notice explains how to use Copy instead. |
| FR-EXP-05 | The author can copy the Markdown to the clipboard. | Done | "Copy markdown" shows "Manuscript copied to the clipboard." If clipboard access fails, a notice asks the author to select the text and copy it manually. |
| FR-EXP-06 | The author can close the export dialog. | Done | "Close", the close icon, and the Escape key close the dialog. |
| FR-EXP-07 | The author can export DOCX, EPUB, and PDF. | Planned (v0.3.0) | `ExportFormat` already names these formats; `ExportBook` returns an "cannot export ... yet" error for unsupported formats. |
| FR-EXP-08 | The author can export a book cover. | Planned (v0.3.0) | No cover model or UI in v0.1.0. |

### 6.5 AI assistant

| ID | Requirement | Status | Notes |
| --- | --- | --- | --- |
| FR-AI-01 | The workspace shows where AI help will live. | Done | Assistant pane shows the "v0.2" pill and the heading "AI help arrives in v0.2". |
| FR-AI-02 | A provider-neutral AI port exists. | Done (library only) | `AiProvider.complete` accepts chat messages and optional model, temperature, and max tokens, and returns text, model, and provider. |
| FR-AI-03 | An OpenAI-compatible provider adapter exists. | Done (library only) | `OpenAiCompatibleProvider` sends POST requests to `<baseUrl>/chat/completions` with optional bearer token. Tested with an injected fetch. |
| FR-AI-04 | A chapter draft suggestion use case exists. | Done (library only) | `SuggestChapterDraft` with `buildChapterPrompt`: developmental editor system prompt, outline, current chapter, last 6000 characters of existing text, optional author instruction. It never saves the draft. |
| FR-AI-05 | The author can configure one or more providers with their own API keys. | Planned (v0.2.0) | Providers: OpenAI, Anthropic, Google, OpenRouter, Ollama or other local OpenAI-compatible endpoints. |
| FR-AI-06 | API keys are stored in the operating system keychain. | Planned (v0.2.0) | No key storage of any kind exists in v0.1.0. |
| FR-AI-07 | The author can request a draft from the Assistant pane and insert it into a chapter. | Planned (v0.2.0) | The draft is shown for review and inserted only on an explicit author action. |
| FR-AI-08 | Draft responses stream into the Assistant pane. | Planned (v0.2.0) | Current port returns a complete response only. |
| FR-AI-09 | AI requests send book context only to the provider the author configured. | Planned (v0.2.0) | Prompt assembly exists as `buildChapterPrompt`. No live request is made in v0.1.0. |

### 6.6 Desktop shell, settings, and storage

| ID | Requirement | Status | Notes |
| --- | --- | --- | --- |
| FR-SYS-01 | AuthorCraft runs as a Tauri 2 desktop window. | Done | Window 1280x800, minimum 960x640, strict CSP, identifier `com.authorcraft.app`. |
| FR-SYS-02 | The Rust shell exposes basic app metadata. | Done | `app_info` returns product name and version. The opener plugin is registered. |
| FR-SYS-03 | The app includes a settings area. | Planned (v0.2.0 for provider setup) | No settings UI exists in v0.1.0. |
| FR-SYS-04 | The library is stored in SQLite. | Planned (v1.0.0) | Browser local storage is the v0.1.0 store. A migration path is required. |
| FR-SYS-05 | Installers are signed and the app updates itself. | Planned (v1.0.0) | No release packaging or update channel yet. |

## 7. Nonfunctional requirements

| ID | Requirement | Status | Notes |
| --- | --- | --- | --- |
| NFR-01 | Manuscript data stays on the device unless the author configures an AI provider. | Done for v0.1.0 | The v0.1.0 UI makes no network requests. |
| NFR-02 | Visual output follows the AuthorCraft design system. | Done | Tokens generated from `tokens/authorcraft.tokens.json`; Space Grotesk and JetBrains Mono self-hosted; Phosphor icons at light weight only; no glassmorphism, decorative gradients, blur, backdrop-filter, emoji, Inter, or system font stacks. |
| NFR-03 | Component CSS uses token variables, not raw color values. | Done | Stylelint 16 rejects hex colors, named colors, rgb/hsl, gradients, blur, backdrop-filter, and font families that do not use `var(--font-family-*)`. |
| NFR-04 | Code style and docstrings are enforced. | Done | ESLint 9 flat config with `eslint-plugin-jsdoc` and the local `no-ai-slop` plugin (banned phrases and em dashes). Prettier 3. |
| NFR-05 | Automated tests cover domain, infrastructure, use cases, composition, UI, and the Rust command. | Done | 63 Vitest tests pass across 8 files. Playwright smoke test and Rust unit test exist. `pnpm check` is green. |
| NFR-06 | A CI workflow is defined for pushes and pull requests. | Done (workflow defined) | `.github/workflows/ci.yml` defines a web job, a rust job, and a voice job. Hosted runs are not observed from this snapshot. |
| NFR-07 | Baseline accessibility is built into the workspace. | Done (baseline) | Labelled inputs, `aria-current`, polite save status, dialog semantics, Escape to close. Full accessibility audit: Planned (v1.0.0). |
| NFR-08 | Secrets are not committed and vulnerabilities have a reporting path. | Done | `.gitleaks.toml`, the gitleaks scan in `.github/workflows/security.yml`, `.github/dependabot.yml`, and `SECURITY.md` are present. |
| NFR-09 | The app remains usable on a laptop screen. | Done | Minimum window 960x640. |

## 8. Out of scope

The following are not part of the product through v1.0.0 unless the roadmap changes:

- AuthorCraft accounts, cloud sync, or hosted manuscript storage.
- Real-time collaboration or multi-author projects.
- Subscription billing or resale of AI model access.
- Web publishing, store distribution, or print-on-demand ordering.
- Mobile or tablet apps.

## 9. Success metrics

AuthorCraft collects no telemetry in v0.1.0. Success is measured through local checks, manual usability sessions, and release quality:

| Metric | Target | How it is checked |
| --- | --- | --- |
| First draft started | A new user creates a book and saves a chapter within 3 minutes of first launch without help | Moderated usability session |
| Data survives restart | 100 percent of edits made in a session remain after reload or relaunch | Manual check plus automated persistence tests |
| Export works | Markdown download or copy succeeds in every supported runtime | Manual check plus component and e2e tests |
| Quality gate | `pnpm check` passes on every release commit | Local and CI run |
| AI transparency (v0.2.0 and later) | The active provider and model are visible whenever AI help is used | Usability session and review |

## 10. Risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Browser local storage is cleared or has size limits | Authors lose drafts | Show save state plainly; plan SQLite storage and backup-friendly storage for v1.0.0; document the limitation now |
| Corrupt stored JSON | Library appears empty | Repository ignores unreadable data and returns an empty list; a recovery path is an open question |
| API keys leak through logs or renderer storage | Provider account compromise | Planned OS keychain storage in v0.2.0; no keys in local storage or source; gitleaks config and secret scan workflow |
| Provider APIs change or differ | AI features break | Provider-neutral port, contract tests per adapter, readable errors with next steps |
| Solo-developer capacity | Releases slip or grow | Two-week sprints, one risky item per sprint, planned scope capped at about 70 percent of capacity |
| Export fidelity differs by reader | Files look wrong for readers | Validate v0.3.0 exports in common readers before release |
| Scope grows beyond the workspace | v0.1.0 never ships | Explicit Done and Planned lists in [MVP.md](MVP.md); deferred items recorded in [ROADMAP.md](ROADMAP.md) |

## 11. Release criteria for v0.1.0

- Every Done requirement in section 6 is present and covered by tests.
- `pnpm check` passes: typecheck, lint, lint:css, format:check, tests, and production build.
- `pnpm test:coverage` and `pnpm test:e2e` pass.
- Rust checks pass: `cargo fmt --check`, `cargo clippy -- -D warnings`, and `cargo test` in `src-tauri`.
- The hosted CI run for the release commit is green, or any gap is recorded in release notes.
- Known limitations in [MVP.md](MVP.md) are documented for users.
- Version 0.1.0 is set in `package.json`, `Cargo.toml`, and `tauri.conf.json` and tagged in the repository.

## 12. Open questions

1. Should deleting a book require typing the title, or a single confirmation dialog?
2. Should chapter reordering ship as a workspace follow-up before or after AI help?
3. How should existing local storage libraries migrate to SQLite in v1.0.0, and should the app keep a backup before migrating?
4. Should reading time appear in the status bar, and at what word count does it become useful?
5. Which export template options (trim size, chapter breaks, fonts) belong in v0.3.0 versus later?
6. Should the app offer any optional, opt-in diagnostics, or remain fully silent on telemetry?

## 13. Related documents

- [MVP.md](MVP.md): exact v0.1.0 scope, architecture as built, and known limitations.
- [ROADMAP.md](ROADMAP.md): planned releases from v0.2.0 to v1.0.0.
- [USER_STORIES.md](USER_STORIES.md): stories with Given/When/Then acceptance criteria.
- [USER_JOURNEYS.md](USER_JOURNEYS.md): end-to-end journeys for Done and Planned flows.
- [SPRINTS.md](SPRINTS.md): solo-developer sprint plan and release cadence.
