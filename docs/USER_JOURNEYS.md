# AuthorCraft User Journeys

| Field | Value |
| --- | --- |
| Version | 0.1.0 |
| Date | December 2026 |
| Status | v0.1.0 journeys Done; later journeys Planned |
| Related | [PRD.md](PRD.md), [MVP.md](MVP.md), [USER_STORIES.md](USER_STORIES.md), [SPRINTS.md](SPRINTS.md) |

## 1. How to read this document

Each journey traces one author from intent to outcome. Step tables name the author action, what AuthorCraft does, and the release status. **Done** journeys describe v0.1.0 behavior as built. **Planned** journeys describe the intended experience for later releases and may change during design and sprint planning. Story IDs refer to [USER_STORIES.md](USER_STORIES.md).

## 2. Journey map

| ID | Journey | Primary persona | Release | Status |
| --- | --- | --- | --- | --- |
| J1 | First book, first saved chapter | Maya, solo author | v0.1.0 | Done |
| J2 | Return to the manuscript and switch books | Maya | v0.1.0 | Done |
| J3 | Grow the outline chapter by chapter | Daniel, coach | v0.1.0 | Done |
| J4 | Export Markdown and share it | Daniel, Priya | v0.1.0 | Done |
| J5 | Get a chapter draft from the Assistant | Maya | v0.2.0 | Planned |
| J6 | Publish in common ebook formats | Priya, creator | v0.3.0 | Planned |
| J7 | Keep story facts straight with the book bible | Maya | v0.4.0 | Planned |
| J8 | Install, update, and move to SQLite | All | v1.0.0 | Planned |

## 3. J1: First book, first saved chapter (Done, v0.1.0)

**Persona:** Maya, who has 30 minutes before work and a book she keeps meaning to write.

**Goal:** Go from opening AuthorCraft to seeing her first paragraph saved on her device.

**Precondition:** AuthorCraft is launched with an empty or loaded library.

| Step | Author action | What AuthorCraft does | Status |
| --- | --- | --- | --- |
| 1 | Opens the app | Loads books from `authorcraft.library.v1`. With no books, shows "Write your next book" and a "New book" action. | Done |
| 2 | Chooses "New book" | Creates and saves "Untitled book", marks it active, and shows "Start the first chapter" in the editor. | Done |
| 3 | Clicks the top bar title, types "The Quiet Launch", presses Enter | Trims the title, saves it through `UpdateBookDetails`, and updates the Library entry. | Done |
| 4 | Chooses "Add chapter" | Appends "Untitled chapter" at the next sequential position, opens it, and marks it active in the outline. | Done |
| 5 | Replaces the chapter title with "Opening" | Saves the non-blank title through the save queue and updates the outline entry. | Done |
| 6 | Types a paragraph in "Chapter text" | Updates the editor and word counts immediately, shows "Saving", then "Saved to this device" when the queued save completes. | Done |
| 7 | Closes the app and reopens it the next day | Loads the book and its first chapter with the saved title, chapter title, and text. | Done |

**Success:** Maya sees her paragraph and the "Saved to this device" state, closes the app without worry, and finds the work intact on return.

**Failure branches**

- If browser storage cannot be reached, AuthorCraft falls back to memory. Writing works, but the session does not survive a reload and the app shows no storage warning. This is a known v0.1.0 limitation.
- If a save throws, a dismissible notice shows the readable error message and the save status returns to idle. The draft stays in the editor so the author can retry by editing or copy the text.
- If a chapter title is cleared, no blank title is saved; leaving the field restores the saved title.

**Related stories:** US-101, US-102, US-104, US-105, US-107, US-108, US-109.

## 4. J2: Return to the manuscript and switch books (Done, v0.1.0)

**Persona:** Maya, now working on two books.

**Goal:** Resume the most recent book quickly and move to another project without losing context.

**Precondition:** At least two books exist in the local library.

| Step | Author action | What AuthorCraft does | Status |
| --- | --- | --- | --- |
| 1 | Launches the app | Lists books most recently updated first. Opens the first book and its first chapter. | Done |
| 2 | Reviews the Library pane | Shows each book's title and chapter count, with the active book marked. | Done |
| 3 | Selects another book | Marks it active, loads its title in the top bar, opens its first chapter, or shows "Start the first chapter" if it has none. | Done |
| 4 | Selects a chapter in the Outline | Loads that chapter into the editor, marks it active, resets the save indicator, and recalculates chapter word count. | Done |
| 5 | Reopens the first book | Shows its saved title and opens its first chapter again. | Done |

**Success:** The author never wonders which book or chapter is open. The top bar, active Library item, active outline item, and word counts agree.

**Gap:** There is no way to delete a book from the Library in v0.1.0. Cleanup is Planned (US-114).

**Related stories:** US-102, US-103, US-106.

## 5. J3: Grow the outline chapter by chapter (Done, v0.1.0)

**Persona:** Daniel, turning a coaching method into eight chapters.

**Goal:** Build an outline and draft each chapter in order.

**Precondition:** An open book, with or without existing chapters.

| Step | Author action | What AuthorCraft does | Status |
| --- | --- | --- | --- |
| 1 | Chooses "Add chapter" and renames it "Why teams stall" | Saves the new chapter at position 0 and updates the outline to show "01 Why teams stall". | Done |
| 2 | Writes the chapter and watches word counts | Shows "N words in chapter" and the book total. Tokens without letters or digits are ignored. | Done |
| 3 | Adds a second and third chapter | Appends each at the next sequential position and numbers them 02 and 03. | Done |
| 4 | Selects chapter 01 from the outline and revises it | Saves edits through the same queue and updates the book word count. | Done |
| 5 | Wants to move chapter 03 before chapter 02 | No reorder control exists in v0.1.0. Chapters stay in creation order. | Gap, Planned |

**Success:** The outline reflects every chapter in a stable order, and each chapter saves independently.

**Known gaps:** Reordering (US-115), deleting chapters (US-114), chapter status and summary editing, and book metadata editing are Planned and not scheduled.

**Related stories:** US-105, US-106, US-107, US-108, US-109.

## 6. J4: Export Markdown and share it (Done, v0.1.0)

**Persona:** Daniel wants to send a draft to an editor. Priya wants to paste a chapter into her newsletter tool.

**Goal:** Leave AuthorCraft with clean Markdown in a file or on the clipboard.

**Precondition:** An open book with at least one chapter.

| Step | Author action | What AuthorCraft does | Status |
| --- | --- | --- | --- |
| 1 | Chooses "Export" in the top bar | Renders the book through `ExportBook` and opens the "Export manuscript" dialog. | Done |
| 2 | Reads the dialog | Shows "Markdown file: <slug>.md" and a preview starting with `# Book title`, then `## Chapter title` sections in outline order. | Done |
| 3 | Chooses "Download .md" | Downloads a `.md` file with the previewed text and shows "Downloaded <filename>." The dialog stays open. | Done |
| 4 | Chooses "Copy markdown" | Copies the full Markdown to the clipboard and shows "Manuscript copied to the clipboard." | Done |
| 5 | Closes the dialog | Closes on Close, the close icon, or Escape. | Done |

**Failure branches**

- Clipboard blocked: notice reads "Clipboard access is blocked. Select the text and copy it manually." The preview is focusable so the author can select the text.
- Download blocked: notice reads "This preview cannot save files. Use Copy to move the manuscript into your editor."
- Unsupported format requested through the use case: `ExportBook` returns `UNSUPPORTED_EXPORT_FORMAT` with a message telling the author to choose Markdown for now.

**Notes:** Subtitle, author, and description appear in the exported Markdown when set on the book, but v0.1.0 has no UI to edit them and new books start with them empty. Filenames derive from the book title, for example "The Quiet Launch" becomes `the-quiet-launch.md`.

**Related stories:** US-110, US-111.

## 7. J5: Get a chapter draft from the Assistant (Planned, v0.2.0)

**Persona:** Maya, stuck at the start of chapter four.

**Goal:** Ask her chosen AI provider for a draft that matches her outline and voice, review it, and insert only what she wants.

**Precondition:** v0.2.0 is installed, the author has a provider account or a local model, and a chapter is open.

**This journey is Planned and not built.** Steps describe intended behavior.

| Step | Author action | Intended system response |
| --- | --- | --- |
| 1 | Opens provider settings and picks OpenAI, Anthropic, Google, OpenRouter, or a local Ollama endpoint | Shows only the fields that provider needs, including model and endpoint where relevant |
| 2 | Enters an API key if required and tests the connection | Stores the key in the OS keychain, shows a clear success or failure message, never writes the key to local storage or logs |
| 3 | Opens the Assistant pane for chapter four | Shows the active provider and model and an instruction field |
| 4 | Types "Draft an opening scene where the founder admits the delay" and sends | Streams a draft into the Assistant pane, using book metadata, outline, current chapter, the last 6000 characters, and the instruction |
| 5 | Watches the draft arrive, stops early if the direction is wrong | Keeps the chapter text untouched while the draft streams |
| 6 | Chooses "Insert" or discards the draft | Inserting adds the text to the chapter and saves through the save queue. Discarding leaves the chapter unchanged. |
| 7 | Returns to writing or asks for another draft | The inserted text becomes part of the chapter and the context for the next request |

**Success:** Maya gets a useful start in her own voice, understands which provider received her text, and keeps final control of the manuscript.

**Failure branches:** Missing key, rejected request with an HTTP status, rate limit, empty response, stopped stream, unreachable local server. Each shows a readable notice with a next step and never changes chapter text.

**Related stories:** US-201, US-202, US-203, US-204, US-205, US-206.

## 8. J6: Publish in common ebook formats (Planned, v0.3.0)

**Persona:** Priya, ready to sell or give away her ebook.

**Goal:** Export a complete book with a cover in formats readers and stores accept.

**This journey is Planned and not built.**

| Step | Author action | Intended system response |
| --- | --- | --- |
| 1 | Opens Export and chooses DOCX, EPUB, or PDF | Shows the format choice and the chapter order that will be used |
| 2 | Creates or attaches a cover | Shows a preview and includes the cover in formats that support one |
| 3 | Exports the file | Writes the file with title, metadata, chapter headings, and navigation where supported, then reports the result |
| 4 | Opens the file in a reader or editor | Chapters appear in outline order with the expected headings and cover |

**Success:** A reader can open the exported file without errors, and the author did not have to reformat the manuscript elsewhere.

**Failure branches:** A failed export shows a readable notice and leaves the manuscript unchanged. Books without a cover still export.

**Related stories:** US-301.

## 9. J7: Keep story facts straight with the book bible (Planned, v0.4.0)

**Persona:** Maya, writing a novel with recurring characters and places.

**Goal:** Record characters, places, and notes, and have the assistant respect them.

**This journey is Planned and not built.**

| Step | Author action | Intended system response |
| --- | --- | --- |
| 1 | Opens the book bible | Lists notes, characters, and places for the active book |
| 2 | Adds a character with a description and aliases | Saves the entry locally and restores it after reload |
| 3 | Returns to chapter drafting and requests an AI draft, selecting the character entry | Includes the selected entry in the prompt and shows which entries are sent |
| 4 | Edits or removes an entry | Persists the change without touching chapter text |

**Success:** Continuity facts live next to the manuscript, and the author can see exactly which facts the assistant receives.

**Related stories:** US-401.

## 10. J8: Install, update, and move to SQLite (Planned, v1.0.0)

**Persona:** All personas, installing the released app or upgrading from v0.4.0.

**Goal:** Install a trusted build, keep existing books, and receive updates.

**This journey is Planned and not built.**

| Step | Author action | Intended system response |
| --- | --- | --- |
| 1 | Runs the signed installer | Completes installation without security warnings and launches AuthorCraft |
| 2 | Launches v1.0.0 for the first time with an existing local storage library | Backs up the old data, migrates books and bible data to SQLite, and reports what moved |
| 3 | Writes and exports | Reads and writes all data through SQLite while every v0.1.0 flow works the same way |
| 4 | Uses the app with keyboard and screen reader | Every control is reachable, named, and ordered sensibly |
| 5 | Accepts an update | Shows the new version, installs it, and reports the result |

**Success:** Nothing is lost in the move to SQLite, installs are trustworthy, and updates are uneventful.

**Failure branches:** A failed migration leaves original local storage data untouched and shows a recovery message.

**Related stories:** US-501, US-502, US-503.

## 11. Cross-journey observations

1. **Trust depends on plain status.** "Saving", "Saved to this device", and export notices carry most of the author's confidence. New features should reuse these patterns rather than invent new ones.
2. **The top bar is the anchor.** The book title field and Export action stay in one place across journeys. Planned settings and assistant controls belong in their own panes to keep the top bar calm.
3. **Placeholders must stay honest.** v0.1.0 shows the Assistant pane with no controls. v0.2.0 should reveal controls only when a provider is configured, or show a clear setup action.
4. **Gaps are visible in the outline.** Authors who want to reorder or delete chapters hit the limit in J3. Release notes should name this gap until US-114 and US-115 ship.
5. **Local first changes the failure copy.** Notices explain what happened and what to do next, without blaming the author, in every journey.

## 12. Related documents

- [USER_STORIES.md](USER_STORIES.md): acceptance criteria for every story named here.
- [MVP.md](MVP.md): v0.1.0 behavior and limitations behind the Done journeys.
- [ROADMAP.md](ROADMAP.md): release content behind the Planned journeys.
- [SPRINTS.md](SPRINTS.md): sprint sequence for the Planned journeys.
