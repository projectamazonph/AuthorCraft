# Data Flow

How data moves through AuthorCraft v0.1.0 at runtime: from the author's input in the React workspace, through use cases, to `localStorage` and back. Planned flows are labeled Planned. Related: [ARCHITECTURE.md](ARCHITECTURE.md), [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md), [API_SPECIFICATION.md](API_SPECIFICATION.md).

## Actors and stores

| Actor or store | Role |
| --- | --- |
| `App.tsx` | Owns UI state (books, active ids, drafts, notice, save state, export result) and calls use cases |
| `AppContainer` | Holds wired use cases created by `createContainer()` |
| Use cases | Validate preconditions, call domain functions, persist through `BookRepository` |
| `BookRepository` | Active adapter: `LocalStorageBookRepository`, or `InMemoryBookRepository` as fallback |
| `localStorage` | JSON array of books under `authorcraft.library.v1` |
| AI provider (dormant) | `OpenAiCompatibleProvider`, used only if `SuggestChapterDraft` is invoked with one |

In v0.1 no data leaves the device except when the author copies Markdown to the clipboard or downloads the `.md` file.

## Boot and initial selection

1. `App` creates a container once with `useState(() => container ?? createContainer())`.
2. On mount, an effect calls `services.listBooks.execute()`.
3. `ListBooks` calls `books.list()` and sorts the result by `updatedAt` descending.
4. If the list is non-empty, `App` selects the first book, sets `bookTitleDraft` to its title, computes `orderedChapters(book)`, and opens the first chapter by copying its title and content into `titleDraft` and `contentDraft`.
5. If the list is empty, the editor pane shows the "Write your next book" empty state.
6. If loading throws, `describeError` converts the error into a notice shown in the top notice bar. Loading still finishes so the empty state can render.

`LocalStorageBookRepository.list()` reads the key, parses JSON, keeps entries that look like books, and returns deep copies. Missing keys, invalid JSON, non-array payloads, and entries missing string `id`, `title`, `updatedAt`, or array `chapters` do not throw; they yield an empty or filtered list.

## Creating a book

```text
New book click
  -> App.handleNewBook
  -> CreateBook.execute({})
  -> createBook({ title: 'Untitled book', now })
  -> BookRepository.save(book)
  -> App.applyBook(book), set active book, clear chapter drafts
```

`CreateBook` substitutes `Untitled book` when the request title is blank, then delegates validation and normalization to the domain. `applyBook` inserts or replaces the book in React state and re-sorts by `updatedAt` descending, so the new book appears first. `openChapter(null)` clears the chapter editor and returns the save indicator to idle.

## Selecting a book or chapter

- Clicking a library item calls `selectBook(book)`. It clears the notice, sets the active book, resets `bookTitleDraft`, and opens the first chapter in `orderedChapters(book)`, or clears the editor if the book has none.
- Clicking an outline item calls `openChapter(chapter)`. It updates `activeChapterRef.current`, `activeChapterId`, `titleDraft`, and `contentDraft`, and resets `saveState` to `idle`.

Chapter lists are always derived with `orderedChapters`: ascending `position`, then title as a tie-breaker.

## Renaming a book inline

The top bar renders an input bound to `bookTitleDraft` when a book is active.

| Event | Behavior |
| --- | --- |
| Typing | Updates `bookTitleDraft` only; nothing is saved yet |
| Blur or Enter | Enter blurs the field, which triggers `handleBookTitleCommit` |
| Blank after trim | Restores `bookTitleDraft` to the current `activeBook.title`; no use case call |
| Unchanged after trim | No use case call |
| Changed | Calls `updateBookDetails.execute({ bookId, title })`, then `applyBook` and resets the draft to the saved title |
| Error | Shows the error message as a notice and leaves the draft as typed |

`UpdateBookDetails` loads the book, throws `BOOK_NOT_FOUND` if missing, applies `updateBookDetails` with the injected clock, saves, and returns the updated book. The domain trims the title and bumps `updatedAt`.

## Adding a chapter

1. `handleAddChapter` calls `services.addChapter.execute({ bookId: activeBook.id })`.
2. `AddChapter` loads the book (or throws `BOOK_NOT_FOUND`), defaults the title to `Untitled chapter`, calls `addChapterToBook` with the clock, and saves the updated book.
3. The domain assigns `position` as the highest existing position plus one (zero when the outline is empty) and creates the chapter with empty content and summary and status `draft`.
4. `App` applies the updated book and opens the new chapter in the editor.

## Editing a chapter and autosave

Two editors feed the same queue:

- Chapter title input: each non-blank change updates `titleDraft` and queues a save of `{ title: value, content: contentDraft }`. A blank value updates only the local draft; on blur, a blank draft is restored to the saved chapter title.
- Prose textarea: each change updates `contentDraft` and queues a save of `{ title: titleDraft.trim() || activeChapter.title, content: value }`.

```text
change event
  -> setSaveState('saving')
  -> saveQueue.current = saveQueue.current.then(async () => {
         const updated = await saveChapter.execute({ bookId, chapterId, ...patch })
         applyBook(updated)
         if (activeChapterRef.current === chapterId) setSaveState('saved')
       })
```

Properties of the queue:

1. Ordering: each save waits for the previous promise, so `SaveChapter` calls run one at a time in edit order. The last edit queued is the last write.
2. Full-book patches: each call loads the latest stored book, applies the patch through `updateChapter`, bumps chapter and book timestamps, and saves the whole book. Because saves are serialized and each reloads by id, later saves build on earlier ones.
3. Indicator: `Saving` displays while any queued save is pending. `Saved to this device` shows only when the save that just resolved belongs to the currently open chapter. Switching chapters resets the indicator to idle.
4. Errors: a failed save sets the notice to the error message and resets the indicator to idle. The promise chain continues, so later edits still attempt to save.
5. Active-chapter guard: `activeChapterRef` is updated in `openChapter` so a save that resolves after the author switches chapters does not mark the newly opened chapter as saved.

`SaveChapter` errors:

| Condition | Error | Shown message |
| --- | --- | --- |
| Book missing | `UseCaseError` `BOOK_NOT_FOUND` | The book is no longer in the library; pick another or create one |
| Chapter missing | `DomainError` `CHAPTER_NOT_FOUND` | The chapter is no longer in the outline; refresh and try again |
| Blank chapter title | `DomainError` `CHAPTER_TITLE_REQUIRED` | A chapter needs a title before it can be saved |
| Storage write fails (for example quota) | Adapter exception | The exception message through `describeError` |

Note that `updateChapter` trims titles. Because the editor sends the draft title with each content save, the stored title is trimmed while `titleDraft` keeps the author's spacing until remount.

## Word counts and reading time

- `chapterWords` is `countWords(contentDraft)`, so the chapter count updates on each keystroke before the save resolves.
- `bookWords` sums `countWords` over ordered chapters, using `contentDraft` for the active chapter and stored content for the rest.
- `countWords` splits on whitespace and ignores tokens that contain no Unicode letter or digit. Punctuation-only tokens such as a lone dash do not count.
- `estimateReadingMinutes` (250 words per minute, rounded up, zero for zero words) exists in `src/domain/services/word-count.ts` and is unit tested. The v0.1 status bar shows word counts only; it does not display reading time yet. Planned UI work can use the domain function without changes.

## Export flow

```text
Export click
  -> ExportBook.execute({ bookId, format: 'markdown' })
       -> lookup exporter for 'markdown'
       -> load book (BOOK_NOT_FOUND if missing)
       -> slugify(title) + '.md' (fallback 'untitled-book.md')
       -> MarkdownBookExporter.render(book)
  -> setExportResult(result)
  -> dialog opens with filename hint and <pre> preview
```

Dialog actions:

| Action | Behavior | Failure handling |
| --- | --- | --- |
| Download .md | Creates a `Blob` with the result MIME type, creates an object URL, clicks a temporary anchor with `download = filename`, removes the anchor, revokes the URL, and sets a notice `Downloaded <filename>.` | Notice explains that the preview cannot save files and suggests Copy |
| Copy markdown | Calls `navigator.clipboard.writeText(content)` and sets a notice that the manuscript was copied | Notice explains that clipboard access is blocked and suggests selecting text manually |
| Close, or Escape inside the dialog, or the X button | Clears `exportResult` and closes the dialog | None |

Filename slugification applies NFKD normalization, strips combining marks, lowercases, replaces non-alphanumeric runs with hyphens, trims hyphens, and falls back to `untitled-book` when the result is empty.

Rendered Markdown order: `# Title`, optional `_Subtitle_`, optional `By Author`, optional description, `---`, then for each ordered chapter `## Chapter title` and its trimmed body when non-empty. Output ends with one newline.

## AI suggestion flow (implemented in code, not reachable from the UI)

`SuggestChapterDraft.execute({ bookId, chapterId, instruction? })`:

1. Load the book; throw `UseCaseError` `BOOK_NOT_FOUND` if missing.
2. Find the chapter in the book; throw `UseCaseError` `CHAPTER_NOT_FOUND` if missing.
3. Call `buildChapterPrompt(book, chapter, instruction)`:
   - System message: developmental editor instructions to match voice and tense, continue naturally, and return only new prose.
   - User message: book title, optional subtitle, author, description, numbered outline (title plus summary when present), current chapter title, existing chapter text, and optional author instruction.
   - Existing chapter text is trimmed and, when longer than 6000 characters, only the last 6000 characters are sent.
   - Empty existing text is represented as `(none yet)`.
4. Call `provider.complete({ messages })`.
5. Return `{ draft: completion.text, providerId: completion.provider, model: completion.model }` without saving anything.

When wired in v0.2, the draft will enter the UI for review before insertion. Token streaming, provider settings, keychain access, and request cancellation are Planned.

## Data leaving the device

| Channel | v0.1 status | Notes |
| --- | --- | --- |
| AI provider HTTP request | Implemented adapter, not called by UI | Would send title, metadata, outline, chapter excerpt (up to 6000 characters), and instruction to the configured base URL |
| Clipboard | Built | Only when the author clicks Copy markdown |
| File download | Built | Browser download of the `.md` file; Tauri filesystem save dialog is Planned |
| Telemetry or analytics | None | No analytics code exists |

## Related documents

- [ARCHITECTURE.md](ARCHITECTURE.md) for layer responsibilities.
- [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) for the stored JSON shape and Planned SQLite design.
- [SECURITY.md](SECURITY.md) for data protection and planned keychain handling.
