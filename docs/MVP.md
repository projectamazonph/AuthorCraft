# AuthorCraft v0.1.0 MVP

| Field | Value |
| --- | --- |
| Version | 0.1.0 |
| Date | December 2026 |
| Status | Scope implemented; release and verification tasks in progress |
| Product | AuthorCraft, github.com/projectamazonph/AuthorCraft |
| Author | Ryan Roland Dabao |
| License | MIT |

**Status legend**

- **Done**: implemented in v0.1.0 and covered by the current test suite.
- **Done (domain only)**: logic exists and is tested, with no UI surface.
- **Done (library only)**: code exists and is tested, but no UI calls it.
- **Planned**: not built. Target release is shown where one exists.

## 1. MVP statement

A solo author can open AuthorCraft, create a book, add chapters, write with automatic local saving, see live word counts, and export the manuscript as Markdown. The assistant pane is visible as a placeholder. No live AI call, account, or network request exists in v0.1.0.

The MVP proves three things: the workspace is calm enough to write in, drafts survive reload and relaunch, and the module boundaries let storage, AI, and export change later without rewriting the domain.

## 2. What ships in v0.1.0 (Done)

| Area | Behavior | Where it lives |
| --- | --- | --- |
| Library storage | Books are stored as a JSON array in browser local storage under `authorcraft.library.v1` behind the `BookRepository` port. `InMemoryBookRepository` exists for tests and as a fallback. | `src/ports/book-repository.ts`, `src/infra/repositories/` |
| Create book | "New book" creates "Untitled book", saves it, adds it to the library, and opens it. | `src/usecases/create-book.ts`, `src/app/App.tsx` |
| List and load | On launch, books load most recently updated first. The first book and its first chapter open automatically. | `src/usecases/list-books.ts`, `src/app/App.tsx` |
| Select book | Clicking a library item opens that book and its first chapter, or the "Start the first chapter" empty state. | `src/app/App.tsx` |
| Rename book | The top bar title field commits on blur or Enter, trims spaces, and restores the saved title when left blank. | `UpdateBookDetails`, `src/app/App.tsx` |
| Add chapter | "Add chapter" appends a chapter titled "Untitled chapter" at the next sequential position and opens it. | `src/usecases/add-chapter.ts`, `src/domain/entities/book.ts` |
| Outline | Chapters are listed in position order with two-digit indexes (01, 02, and so on) and open on click. | `orderedChapters` in `src/domain/entities/book.ts` |
| Chapter editor | Title input and plain-text textarea. Every change saves through a sequential queue. Blank chapter titles are not saved and restore on blur. | `src/usecases/save-chapter.ts`, `src/app/App.tsx` |
| Save status | The status bar shows "Saving" and then "Saved to this device" in a polite live region. | `src/app/App.tsx` |
| Word counts | Live "N words in chapter" and "N words in book" in the status bar. Tokens without letters or digits, such as a lone dash, are ignored. | `src/domain/services/word-count.ts` |
| Reading time | `estimateReadingMinutes` at 250 words per minute, rounded up, with 0 for 0 words and a minimum of 1 minute otherwise. Not displayed in the UI. | `src/domain/services/word-count.ts` |
| Markdown export | "Export" opens a dialog with filename, preview, "Download .md" (Blob download), and "Copy markdown" (clipboard), each with success and failure notices. | `src/usecases/export-book.ts`, `src/infra/exporters/markdown-book-exporter.ts`, `src/app/App.tsx` |
| Assistant placeholder | Right pane shows an "Assistant" heading, a "v0.2" pill, and "AI help arrives in v0.2". No input, no request, no key storage. | `src/app/App.tsx` |
| Desktop shell | Tauri 2 window at 1280x800 with minimum 960x640, strict CSP, identifier `com.authorcraft.app`, `app_info` command, and opener plugin. | `src-tauri/src/lib.rs`, `src-tauri/tauri.conf.json` |
| Design system | Tokens in `tokens/authorcraft.tokens.json` build to `src/styles/tokens.css` through Style Dictionary v5. Space Grotesk and JetBrains Mono are self-hosted. Phosphor icons use light weight only. | `scripts/build-tokens.mjs`, `src/styles/` |

## 3. Out of scope for v0.1.0 (Planned)

| Item | Status | Note |
| --- | --- | --- |
| Delete book or chapter in the UI | Planned | `BookRepository.remove` exists and both repository adapters implement it. No use case or UI exposes deletion. |
| Reorder chapters | Planned | Outline order equals creation order in v0.1.0. |
| SQLite storage | Planned (v1.0.0) | Local storage is the only durable store in v0.1.0. |
| DOCX, EPUB, PDF export | Planned (v0.3.0) | `ExportFormat` names the formats; only Markdown has an exporter. Unsupported formats return a `UseCaseError` with code `UNSUPPORTED_EXPORT_FORMAT`. |
| Cover export | Planned (v0.3.0) | No cover model or UI. |
| Live AI calls | Planned (v0.2.0) | Ports, adapter, and prompt builder exist, but nothing in the UI invokes them. |
| Provider settings UI | Planned (v0.2.0) | No settings screen of any kind. |
| Secure API key storage | Planned (v0.2.0) | OS keychain integration is not started. |
| Anthropic and Google native adapters, streaming | Planned (v0.2.0) | Only an OpenAI-compatible request/response adapter exists. |
| Book metadata editing (subtitle, author, description) | Planned (not scheduled) | Accepted by `UpdateBookDetails`; the UI edits the title only. |
| Chapter status and summary editing | Planned (not scheduled) | Present on the `Chapter` entity; no UI. |
| Import of existing manuscripts | Planned (not scheduled) | Not part of the v0.1.0 scope. |

## 4. Architecture as built

Dependencies point inward across five layers. The UI calls use cases; only the composition root builds concrete adapters.

| Layer | Path | Contents |
| --- | --- | --- |
| Domain | `src/domain` | `entities/book.ts` (`Book`, `Chapter`, `ChapterStatus` as `draft`, `revising`, or `done`, `DEFAULT_BOOK_TITLE`, `DEFAULT_CHAPTER_TITLE`, pure functions `createBook`, `updateBookDetails`, `addChapterToBook`, `updateChapter`, `orderedChapters`), `errors.ts` (`DomainError` with user-facing messages), `services/word-count.ts` (`countWords`, `countBookWords`, `estimateReadingMinutes`) |
| Ports | `src/ports` | `BookRepository` (list, get, save, remove), `AiProvider` (`complete`), `BookExporter` (format, extension, mimeType, render) |
| Use cases | `src/usecases` | `CreateBook`, `ListBooks`, `UpdateBookDetails`, `AddChapter`, `SaveChapter`, `ExportBook` (plus `slugify`), `SuggestChapterDraft` (plus `buildChapterPrompt`), `UseCaseError` with a stable `code` and readable message |
| Infrastructure | `src/infra` | `InMemoryBookRepository`, `LocalStorageBookRepository`, `OpenAiCompatibleProvider`, `MarkdownBookExporter` |
| Composition | `src/composition/container.ts` | `createContainer` with DI options `books`, `storage`, `now`, and `aiProvider`; `resolveBookRepository` chooses local storage when available and falls back to memory |

UI lives in `src/app/App.tsx` and `src/app/App.css` with primitives `Button` and `EmptyState` in `src/components`. Styling uses `src/styles/global.css` and generated `src/styles/tokens.css`.

### 4.1 Dependency wiring

- `createContainer()` builds `listBooks`, `createBook`, `updateBookDetails`, `addChapter`, `saveChapter`, `exportBook`, and the repository. It adds `suggestChapterDraft` only when an `aiProvider` option is passed.
- The app calls `createContainer()` with no options, so the default container has no AI provider and the assistant pane has nothing to call.
- `resolveBookRepository` uses `LocalStorageBookRepository` when `window.localStorage` is reachable. If accessing it throws, the app uses `InMemoryBookRepository`, so the session works but does not persist.

### 4.2 Storage behavior

- `LocalStorageBookRepository` reads and writes one key, `authorcraft.library.v1`, holding a JSON array of books.
- On read, missing data, invalid JSON, or a non-array value returns an empty list. Array entries lacking a string `id`, string `title`, string `updatedAt`, or array `chapters` are filtered out.
- `save` replaces a book with the same id and appends new books. `list` and `get` return deep copies.
- Storage write errors are not swallowed. They surface to the caller and appear in the UI notice with the error message.
- No schema version field exists inside the JSON. The key name carries the `v1` suffix.

### 4.3 Autosave behavior

- `persistChapter` sets save state to "Saving" and chains work onto a single promise queue. Edits made while a save is pending run in order after it.
- On success, the returned book replaces the library entry, the library re-sorts by `updatedAt` descending, and "Saved to this device" appears if that chapter is still open.
- On failure, the notice shows the readable error and save state returns to idle.
- Opening a chapter resets the status bar save state and loads local drafts from that chapter.
- Chapter title edits are ignored while blank. Content edits send the last non-blank title so prose saves still succeed.
- Book title edits commit only on blur or Enter, not on each keystroke.

### 4.4 Markdown export behavior

- Supported format: `markdown` only, extension `md`, MIME type `text/markdown;charset=utf-8`.
- Output order: `# Title`, blank lines, optional `_Subtitle_`, `By Author`, description, `---`, then for each chapter in outline order `## Chapter title` and its trimmed body. Output ends with one newline.
- Filename comes from `slugify(book.title)`: NFKD normalization, diacritics removed, lowercase, runs of characters outside `a-z0-9` replaced with `-`, leading and trailing hyphens removed, fallback `untitled-book`.
- Download creates a Blob URL and clicks a temporary anchor. Copy uses `navigator.clipboard.writeText`. Both show a status notice on success and a recovery notice on failure.

## 5. AI code present but not wired

| Piece | Path | What it does | UI access |
| --- | --- | --- | --- |
| AI port | `src/ports/ai-provider.ts` | Defines `AiMessage`, `AiCompletionRequest` (messages, model, temperature, maxTokens), `AiCompletion` (text, model, provider), and `AiProvider.complete` | None |
| OpenAI-compatible adapter | `src/infra/ai/openai-compatible-provider.ts` | POSTs to `<baseUrl>/chat/completions` with an optional bearer token, using an injectable fetch. Throws readable errors for non-2xx responses and empty content. Returns text, model, and provider id. | None |
| Prompt builder | `src/usecases/suggest-chapter-draft.ts` | `buildChapterPrompt` creates a developmental editor system message plus book title, optional subtitle, author and description, the numbered outline, current chapter title, the last 6000 characters of chapter text, and an optional author instruction. | None |
| Draft use case | `src/usecases/suggest-chapter-draft.ts` | `SuggestChapterDraft.execute` loads the book and chapter, calls the provider, and returns the draft with provider and model. It does not save anything. | None |
| Container hook | `src/composition/container.ts` | Adds `suggestChapterDraft` only when `options.aiProvider` is supplied. | Not supplied in the app |

Still missing before v0.2.0 can ship: provider settings UI, OS keychain storage, streaming, native Anthropic and Google adapters, draft review and insert UI, cancellation and retry behavior, and a visible indicator of which provider and model receive book text.

## 6. Design system as built

- Source of truth: `tokens/authorcraft.tokens.json`. `pnpm tokens:build` runs `scripts/build-tokens.mjs` (Style Dictionary v5) to generate `src/styles/tokens.css`. Generated CSS is never edited by hand.
- Fonts: Space Grotesk for display and body, JetBrains Mono for code and data, loaded through `@fontsource` packages rather than a network font service.
- Icons: `@phosphor-icons/react` with `weight="light"` only.
- Palette: surface base `#FAF7F2`, raised `#FFFFFF`, sunken `#F0EBE3`; text primary `#1A1A1A`, secondary `#5C5C5C`, muted `#8A8A8A`, inverse `#FFFFFF`; accent `#FF6B35`, accent hover `#E55A28`, accent subtle `#FFE4D9`; border subtle `#E5E0D7`, strong `#1A1A1A`; status success `#2E7D4F`, warning `#B45309`, danger `#B91C1C`, info `#1E5A8A`.
- Type: sizes 12, 14, 16, 18, 24, 32, 48, 64; weights 400, 500, 700 only (no 600); line heights 1.2, 1.5, 1.7.
- Space: 4px scale from 0 to 128. Radius: 0, 4, 8, 12, 9999. Shadows: sm `0 1px 2px rgba(0,0,0,0.06)`, md `0 2px 8px rgba(0,0,0,0.08)`, lg `0 8px 24px rgba(0,0,0,0.12)`, never stacked.
- Motion: 120, 200, 320 ms with easings `cubic-bezier(0.2,0,0,1)`, `cubic-bezier(0.3,0,0,1)`, `cubic-bezier(0.4,0,1,1)`.
- Banned in UI: glassmorphism, decorative gradients, blur or `backdrop-filter`, emoji, Inter or system font stacks, raw hex colors in component CSS.

## 7. Quality and verification

| Check | Tools and commands | State |
| --- | --- | --- |
| Types and build | `pnpm typecheck`, `pnpm build` (tsc no emit plus Vite build) | Green |
| Scripts lint | `pnpm lint`: ESLint 9 flat config, `eslint-plugin-jsdoc` requiring descriptions on public exports, local `tools/eslint-plugin-no-ai-slop` with rules `no-ai-slop` and `no-em-dash` | Green |
| Style lint | `pnpm lint:css`: Stylelint 16 with `color-no-hex`, no named colors, no rgb/hsl/gradients/blur, no `backdrop-filter`, and font families that must use `var(--font-family-*)` | Green |
| Formatting | `pnpm format:check`: Prettier 3 | Green |
| Unit and component tests | `pnpm test`: Vitest 4 and Testing Library, 63 tests passing across 8 files in `tests/unit` and `tests/component` | Green |
| Coverage | `pnpm test:coverage`: Vitest with v8 coverage | Script present |
| End-to-end | `pnpm test:e2e`: Playwright smoke test in `tests/e2e/smoke.spec.ts` covering create book, rename, add chapter, write, reload persistence, and export preview | Script and test present |
| Rust shell | `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` in `src-tauri`; `app_info` unit test | Rust test present |
| Combined gate | `pnpm check`: typecheck, lint, lint:css, format:check, test, build | Green |

**Automated tests by file (Vitest):** `tests/unit/domain/book.test.ts`, `tests/unit/domain/word-count.test.ts`, `tests/unit/infra/markdown-book-exporter.test.ts`, `tests/unit/infra/openai-compatible-provider.test.ts`, `tests/unit/infra/repositories.test.ts`, `tests/unit/usecases/usecases.test.ts`, `tests/unit/composition/container.test.ts`, `tests/component/App.test.tsx`.

**Delivery and security files present:** `.github/workflows/ci.yml` defines three jobs. The web job runs frozen install, a generated-tokens drift check, typecheck, lint, lint:css, format:check, `test:coverage`, build, and the Playwright e2e smoke test. The rust job runs fmt, clippy with warnings denied, and cargo test. The voice job runs `node scripts/check-voice.mjs`. `.github/workflows/security.yml` runs a gitleaks secret scan, with configuration in `.gitleaks.toml` at the repository root. `.github/dependabot.yml` and the root `SECURITY.md` are present. Hosted runs of these workflows are not verified from this snapshot; treat them as defined, not observed green.

## 8. Known limitations

1. Books live in browser local storage. Clearing site or app data removes them, and storage quotas apply.
2. Unreadable or malformed library JSON silently yields an empty list. There is no recovery screen.
3. Books and chapters cannot be deleted, and chapters cannot be reordered, from the UI.
4. Book subtitle, author, and description cannot be edited in the UI, and new books start with those fields empty. Markdown export renders them only when they have values.
5. Chapter summary and status exist on the entity but have no UI.
6. Reading time is computed in the domain but not displayed.
7. Markdown is the only export format. DOCX, EPUB, PDF, and covers are planned.
8. AI help is a placeholder. No API key is collected, stored, or sent anywhere.
9. The app creates a book titled "Untitled book" with no prompt for a title first. The author renames it in the top bar.
10. There is no import, backup, or undo beyond editing text back.

## 9. MVP exit checklist

- [x] All Done items in section 2 exist in the working tree.
- [x] `pnpm check` passes, with 63 Vitest tests passing across 8 files.
- [x] Playwright smoke test exists for the core create, write, persist, and export path.
- [ ] `pnpm test:coverage` and `pnpm test:e2e` confirmed passing for the release commit.
- [ ] Hosted CI and security workflow runs confirmed green for the release commit (workflow files present).
- [x] Security files added: `.gitleaks.toml`, `.github/workflows/security.yml`, `.github/dependabot.yml`, `SECURITY.md`.
- [ ] Version 0.1.0 tagged and release notes published.
- [ ] Limitations in section 8 included in release notes.

## 10. Related documents

- [PRD.md](PRD.md): full requirements across releases.
- [ROADMAP.md](ROADMAP.md): v0.2.0 through v1.0.0.
- [USER_STORIES.md](USER_STORIES.md): Done stories for this MVP and Planned stories for later.
- [USER_JOURNEYS.md](USER_JOURNEYS.md): step-by-step journeys, including failure recovery.
- [SPRINTS.md](SPRINTS.md): how the MVP scope maps to sprints and what remains for release.
