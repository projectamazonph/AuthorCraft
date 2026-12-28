# AuthorCraft User Stories

| Field | Value |
| --- | --- |
| Version | 0.1.0 |
| Date | December 2026 |
| Status | v0.1.0 stories Done; later stories Planned |
| Related | [PRD.md](PRD.md), [MVP.md](MVP.md), [ROADMAP.md](ROADMAP.md), [USER_JOURNEYS.md](USER_JOURNEYS.md) |

## 1. How to read this document

- **Done** stories describe behavior implemented and tested in v0.1.0. Each acceptance criterion matches what the app does now.
- **Done (placeholder)** means the story covers a placeholder that ships in v0.1.0, not the working feature named in the placeholder.
- **Planned** stories are not built. Their acceptance criteria are drafts for planning and may change before or during the sprint that builds them.
- Acceptance criteria use Given/When/Then. When a criterion mentions a file or function, that name exists in the repository unless the story is Planned.

## 2. Personas

| Persona | Role | Main need |
| --- | --- | --- |
| Maya | Solo author | Write chapter drafts in short sessions and trust that nothing is lost |
| Daniel | Coach and consultant | Shape a method into an organized manuscript he can export and share |
| Priya | Creator and educator | Reuse existing material, create chapters quickly, and publish in common formats |

## 3. Stories delivered in v0.1.0 (Done)

### US-101 Start a new book (Done, v0.1.0)

As Maya, I want to create a book with one action so that I can start writing without setup.

- Given no book is open after loading, When the library is empty, Then the editor shows "Write your next book" with a "New book" action.
- Given any library state, When I choose "New book", Then a book titled "Untitled book" is saved, added to the Library, selected as active, and opened.
- Given the new book has no chapters, Then the editor shows "Start the first chapter" with an "Add chapter" action.

### US-102 Keep the library on this device (Done, v0.1.0)

As Maya, I want my books stored on my device so that my work is there when I reopen the app.

- Given I created or edited a book, When the app reloads or relaunches, Then books, chapters, titles, and text load from local storage under `authorcraft.library.v1`, and the most recently updated book and its first chapter open.
- Given books have different update times, Then the Library lists them most recently updated first, each with a chapter count such as "1 chapter" or "3 chapters".
- Given browser storage cannot be reached, Then the app uses an in-memory repository for that session and does not show a storage warning. Work in that session does not survive a reload.

### US-103 Switch between books (Done, v0.1.0)

As Priya, I want to move between books so that I can work on more than one project.

- Given two or more books, When I select a book in the Library, Then it becomes active, the "Book title" field shows its title, and its first chapter opens in the editor (or the "Start the first chapter" state appears when it has no chapters).
- Given I switch books, Then the chapter and book word counts in the status bar reflect the selected book.

### US-104 Rename a book inline (Done, v0.1.0)

As Maya, I want to rename a book from the top bar so that the title matches my real working title.

- Given an open book, When I change the "Book title" field and press Enter or leave the field, Then surrounding spaces are trimmed, the title saves, the Library entry updates, and the book moves to its new place in the recently updated order.
- Given I clear the field and press Enter or leave it, Then the previously saved title is restored and nothing is saved.

### US-105 Add a chapter (Done, v0.1.0)

As Maya, I want to add a chapter quickly so that I can start drafting the next section.

- Given an open book, When I choose "Add chapter", Then a chapter titled "Untitled chapter" is appended at the next sequential position, saved, opened in the editor, and marked active in the outline.
- Given the book had one chapter, Then the Library entry then shows "2 chapters" and the status bar counts the new chapter as zero words.

### US-106 See the outline in reading order (Done, v0.1.0)

As Daniel, I want to see chapters in order so that the book follows my planned structure.

- Given a book with chapters, Then the Outline lists them by position with two-digit indexes starting at 01.
- Given I select a chapter in the outline, Then its title and text load into the editor and it is marked active.
- Given a book with no chapters, Then the outline reads "No chapters yet. Add the first one." and the editor offers "Add chapter".
- Given no book is open, Then the outline reads "Create or open a book to plan chapters."

### US-107 Write with automatic saving (Done, v0.1.0)

As Maya, I want every change saved automatically so that I never lose a sentence to a forgotten Save button.

- Given an open chapter, When I type in "Chapter text", Then the editor and word counts update immediately, the status bar shows "Saving", the change is queued behind any pending save, and the status bar shows "Saved to this device" when the save finishes.
- Given rapid edits, Then saves run in order and the latest text is what loads after a reload.
- Given a save fails, Then a dismissible notice shows the readable error message and the save state returns to idle.

### US-108 Rename a chapter (Done, v0.1.0)

As Maya, I want to rename a chapter so that its outline entry matches the section I wrote.

- Given an open chapter, When I enter a non-blank title, Then the change saves through the same save queue and the outline entry updates.
- Given I clear the "Chapter title" field, Then the blank value is not saved, and leaving the field restores the previously saved title.

### US-109 See word counts as I write (Done, v0.1.0)

As Daniel, I want live word counts so that I can judge chapter and book length while drafting.

- Given a chapter with text, Then the status bar shows "N words in chapter" and "N words in book", using "word" when the count is 1. Tokens without letters or digits, such as a lone dash, are ignored.
- Given no chapter is open, Then the status bar shows "No chapter open" and no chapter count.
- Given any word count, Then `estimateReadingMinutes` in the domain returns the count divided by 250 rounded up, 0 for 0 words, and at least 1 minute otherwise. Reading time is not shown in the v0.1.0 UI.

### US-110 Export Markdown (Done, v0.1.0)

As Daniel, I want to export my book as Markdown so that I can share it or move it into another tool.

- Given an open book, When I choose "Export", Then the "Export manuscript" dialog shows "Markdown file: <name>.md", a scrollable preview, and the actions Close, Download .md, and Copy markdown.
- Given a book titled "The Quiet Launch" with a chapter titled "Opening", Then the filename is `the-quiet-launch.md` and the preview contains `# The Quiet Launch` and `## Opening`.
- Given a title with accents, punctuation, or no usable characters, Then the slug is lowercase ASCII words joined by hyphens, or `untitled-book` when nothing remains.
- Given the preview, Then the output is `# Title`, optional subtitle in underscores, optional `By Author`, optional description, `---`, then each chapter as `## Title` with its trimmed body in outline order.
- Given I choose "Download .md" and downloads are allowed, Then a `.md` file with the previewed content downloads, the dialog stays open, and the notice reads "Downloaded <filename>."
- Given I choose Close, the close icon, or press Escape, Then the dialog closes.

### US-111 Copy Markdown and recover from failures (Done, v0.1.0)

As Priya, I want to copy the Markdown or get clear next steps when a browser blocks it.

- Given the export dialog is open, When I choose "Copy markdown" and clipboard access succeeds, Then the full Markdown content is copied and the notice reads "Manuscript copied to the clipboard."
- Given clipboard access is blocked, Then the notice reads "Clipboard access is blocked. Select the text and copy it manually."
- Given the runtime cannot create a download, When I choose "Download .md", Then the notice reads "This preview cannot save files. Use Copy to move the manuscript into your editor."

### US-112 See where AI help will live (Done, placeholder, v0.1.0)

As Priya, I want to know where AI help will appear so that I understand what is available now.

- Given the workspace is open, Then the right pane is labelled "Assistant", shows a "v0.2" pill and the text "AI help arrives in v0.2", and has no prompt field or send action.
- Given I write, save, or export in v0.1.0, Then no AI request is made and no API key is requested.

### US-113 Keep v0.1.0 work on my device (Done, v0.1.0)

As Maya, I want the first version to work entirely on my device so that I can trust where my manuscript lives.

- Given any v0.1.0 workspace action, Then books are read and written only through the local repository, the UI makes no network request, and no account, sign-in, or API key is requested.
- Given the app runs in the Tauri shell, Then the only custom Rust command is `app_info`, which returns the name and version, alongside the opener plugin.

## 4. Planned workspace follow-ups

These stories close gaps named in [MVP.md](MVP.md). They are **Planned**, not scheduled to a release yet.

### US-114 Delete books and chapters (Planned, not scheduled)

As Maya, I want to delete a book or chapter I no longer need so that my library stays clean. `BookRepository.remove` already exists in both adapters; no use case or UI calls it.

- Given a book or chapter, When I choose delete and confirm, Then it is removed from the library or outline and stays removed after reload.
- Given I cancel the confirmation, Then nothing is removed.

### US-115 Reorder chapters (Planned, not scheduled)

As Daniel, I want to move chapters up or down so that the outline matches my intended reading order.

- Given an outline with two or more chapters, When I move a chapter, Then positions update, the new order persists after reload, and export and AI prompts use the new order.

### US-116 Edit book details (Planned, not scheduled)

As Daniel, I want to set a subtitle, author name, and description so that exports carry complete book metadata. The domain and `UpdateBookDetails` already accept these fields; only the UI is missing.

- Given an open book, When I edit subtitle, author, or description and commit, Then trimmed values save through `UpdateBookDetails`, survive reload, and appear in Markdown export.

## 5. Planned stories for v0.2.0 (AI assistant)

### US-201 Connect an AI provider with my own key (Planned, v0.2.0)

As Maya, I want to connect OpenAI, Anthropic, Google, OpenRouter, or a local Ollama endpoint with my own credentials so that AI help runs on my account.

- Given provider settings, When I choose a provider, enter its model and endpoint details, and add my API key where required, Then I can test the connection and save it.
- Given I save a key, Then it is held in the operating system keychain, not in local storage, project files, or logs.
- Given I return later, Then the provider shows as configured with the key masked, and I can replace or remove it.

### US-202 Ask for a chapter draft with book context (Planned, v0.2.0)

As Maya, I want a draft that follows my outline and current chapter so that suggestions fit the book I am writing.

- Given an open chapter and configured provider, When I enter an optional instruction and request a draft, Then the request uses the `buildChapterPrompt` context (book metadata, outline, current chapter, last 6000 characters, instruction) and the result appears in the Assistant pane.
- Given the request is running, Then the pane shows a working state and the chapter text stays unchanged.
- Given the provider fails or returns empty content, Then a readable notice explains what happened and what to do next, and the chapter stays unchanged.

### US-203 Stream draft text (Planned, v0.2.0)

As Maya, I want to see draft text as it arrives so that I can stop early when the direction is wrong.

- Given I request a draft, When the provider streams text, Then the draft appears progressively in the Assistant pane and the chapter stays unchanged.
- Given I stop the request, Then streaming ends, partial text stays visible for review, and nothing is inserted automatically.

### US-204 Insert a draft only when I choose (Planned, v0.2.0)

As Daniel, I want the final say over what enters my manuscript.

- Given a draft in the Assistant pane, When I choose "Insert", Then the text is added to the open chapter, saves through the existing sequential save queue, and the save status updates.
- Given I discard the draft or close the pane, Then chapter text is unchanged.
- No draft is saved to a chapter without an explicit insert action.

### US-205 Use a local model without a key (Planned, v0.2.0)

As Priya, I want to use Ollama or another local OpenAI-compatible server so that drafting works without a hosted account.

- Given a local server, When I configure its base URL and model with no API key, Then no authorization header is sent and drafts work.
- Given the server is unreachable, Then the notice says the local server could not be reached and suggests checking that it is running.

### US-206 Switch providers and models (Planned, v0.2.0)

As Maya, I want to change the active provider or model so that I can trade cost, speed, and quality per chapter.

- Given more than one provider is configured, When I select a different active provider or model, Then the Assistant pane shows that provider and model before the next request and sends requests only there.
- Given I remove the active provider, Then the Assistant pane returns to a not-configured state with no send action.

## 6. Planned stories for v0.3.0 (Publishing export)

### US-301 Export DOCX, EPUB, and PDF with an optional cover (Planned, v0.3.0)

As Daniel, I want publishing formats and a cover so that I can send a manuscript to editors or upload it to stores.

- Given an open book, When I choose DOCX, EPUB, or PDF in the export dialog, Then a file with the matching extension is produced with title, metadata, and chapters in outline order, plus an attached cover where the format supports one.
- Given a cover is created or attached, Then a preview appears before export. Given no cover is set, then export still succeeds without one.
- Given a reader or editor opens the file, Then chapter headings appear in order and EPUB navigation works.
- Given export fails, Then a readable notice appears and the manuscript is unchanged.

## 7. Planned stories for v0.4.0 (Book bible and notes)

### US-401 Keep a book bible and share chosen entries with the assistant (Planned, v0.4.0)

As Maya, I want a book bible and want selected facts available to the assistant so that story details stay consistent.

- Given an open book, When I add, edit, or delete a note, character, or place, Then the change saves locally through a repository port, returns after reload, and leaves chapter text unchanged.
- Given bible entries exist, When I choose entries for a draft request, Then the prompt includes them and the Assistant pane lists which entries are included before the request is sent.
- Given I select no entries, Then prompts match the v0.2.0 behavior.

## 8. Planned stories for v1.0.0 (Release)

### US-501 Move storage to SQLite and migrate my library (Planned, v1.0.0)

As Maya, I want durable file-based storage without losing the books I already wrote.

- Given a library saved under `authorcraft.library.v1`, When I first launch v1.0.0, Then books and bible data migrate to SQLite after a backup, and a message reports what moved.
- Given migration fails, Then the original local storage data stays untouched and a recovery message explains the next step.

### US-502 Install signed builds and receive updates (Planned, v1.0.0)

As Daniel, I want installers I can trust and updates that are easy to apply.

- Given a supported desktop platform, When I install AuthorCraft, Then the installer is signed and the app launches cleanly.
- Given a newer version exists, Then the app shows the available version, applies the update according to the update setting, and reports the result.

### US-503 Use the app with assistive technology (Planned, v1.0.0)

As Priya, I want to use AuthorCraft with a keyboard and screen reader so that every feature is reachable.

- Given I use keyboard or screen reader, When I move through library, outline, editor, assistant, export, settings, and bible, Then every control has an accessible name, focus order matches visual order, and focus stays inside open dialogs.
- Given the accessibility audit lists findings, Then each is fixed or recorded with severity before release.

## 9. Story counts and related documents

**Counts:** 13 Done stories for v0.1.0 (US-101 to US-113) and 14 Planned stories: 3 workspace follow-ups (US-114 to US-116), 6 for v0.2.0 (US-201 to US-206), 1 for v0.3.0 (US-301), 1 for v0.4.0 (US-401), and 3 for v1.0.0 (US-501 to US-503). **Related:** [PRD.md](PRD.md) for requirement IDs, [MVP.md](MVP.md) for evidence behind Done stories, [USER_JOURNEYS.md](USER_JOURNEYS.md) for end-to-end flows, and [SPRINTS.md](SPRINTS.md) for when Planned stories are intended to be built.
