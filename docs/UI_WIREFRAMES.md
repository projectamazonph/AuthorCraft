# AuthorCraft UI Wireframes

Status: current v0.1.0. Last updated: December 2026.
Text wireframes of `src/app/App.tsx` and `src/app/App.css`: hierarchy, shipped copy, and
responsive states, not pixel heights. Planned features are marked planned.

Legend: `[ Label ]` is a button; `(icon)` is a decorative light Phosphor icon; `[ value ]` is
an input; `>` marks the active book or chapter row; `::` is the dimmed dialog backdrop;
`...` marks truncated text. Exact strings appear in quotes in the notes.

At 1081px and wider the grid is a 276px sidebar, a flexible editor capped at a 720px column
with 32px horizontal padding, and a 304px assistant. The top bar and status bar span the full
width. The notice banner, when present, spans full width between the top bar and the workspace.
The default Tauri window is 1280x800 and uses this three-pane layout.

## 1. Library empty state

Shown after loading finishes when no books are stored and no book is active.

```text
+----------------------------------------------------------------------------------------------+
| (feather) AuthorCraft    No book open                                  [ actions: none ]     |
+----------------------------------------------------------------------------------------------+
+---------------------------+-----------------------------------------+------------------------+
| LIBRARY      [+ New book] |                                         | Assistant       [v0.2] |
| No books yet. Start your  |           (BookOpenText icon)           | +--------------------+ |
| first one.                |          Write your next book           | |   (Sparkle icon)   | |
|                           |      Create a book project to plan      | | AI help arrives    | |
| OUTLINE                   |      chapters, draft in a focused       | | in v0.2            | |
| Create or open a book to  |       editor, and export a clean        | | Connect your own   | |
| plan chapters.            |               manuscript.               | | provider to draft  | |
|                           |                                         | | scenes, revise     | |
|                           |             [ + New book ]              | | passages, and      | |
|                           |                                         | | build outlines.    | |
|                           |                                         | | API keys will      | |
|                           |                                         | | stay on this       | |
|                           |                                         | | device.            | |
|                           |                                         | +--------------------+ |
+---------------------------+-----------------------------------------+------------------------+
| No chapter open                                                                              |
+----------------------------------------------------------------------------------------------+
```

- Top bar center is the muted span "No book open", not an input. The 96px actions area is
  empty because there is no active book to export.
- Library has a ghost "New book" Button and the hint "No books yet. Start your first one."
  Outline has no "Add chapter" Button and shows "Create or open a book to plan chapters."
- Main is the default EmptyState: "Write your next book", the description "Create a book
  project to plan chapters, draft in a focused editor, and export a clean manuscript.", and a
  primary "New book" Button. Status bar shows only "No chapter open".
- Before loading finishes the screen differs: the Library list is empty with no hint, "New
  book" is disabled, the main pane is blank, and no loading label or spinner appears. That is a
  known gap, not a designed screen.

## 2. Workspace editor

Shown when a book and one of its chapters are open. Example: "The Quiet Launch", three chapters.

```text
+----------------------------------------------------------------------------------------------+
| (feather) AuthorCraft     [             The Quiet Launch             ]        [ + Export ]   |
+----------------------------------------------------------------------------------------------+
+---------------------------+-----------------------------------------+------------------------+
| LIBRARY      [+ New book] |                                         | Assistant       [v0.2] |
| > The Quiet Launch        |  THE QUIET LAUNCH                       | +--------------------+ |
|   3 chapters              |                                         | |   (Sparkle icon)   | |
|   Field Notes for Makers  |  [ The blank page                 ]     | | AI help arrives    | |
|   1 chapter               |                                         | | in v0.2            | |
|                           |  Every book starts with a silence.      | | Connect your own   | |
| OUTLINE   [+ Add chapter] |  At first it is only a page, blank      | | provider to draft  | |
| > 01  The blank page      |  except for the cursor. Then a          | | scenes, revise     | |
|   02  What readers need   |  sentence arrives, and another follows  | | passages, and      | |
|   03  A promise kept      |  it home.                               | | build outlines.    | |
|                           |                                         | | API keys will      | |
|                           |                                         | | stay on this       | |
|                           |                                         | | device.            | |
|                           |                                         | +--------------------+ |
+---------------------------+-----------------------------------------+------------------------+
| 318 words in chapter      1204 words in book                 Saved to this device            |
+----------------------------------------------------------------------------------------------+
```

- Top bar: 32px primary-ink mark with an accent feather, 18px bold "AuthorCraft", the
  book-title input filling the center (centered text, `aria-label="Book title"`), and the
  primary "Export" Button with a 16px light icon. Enter or blur commits the title; a blank
  draft restores the stored title.
- Library rows are full-width buttons. The active row uses accent-subtle fill and accent
  border, a 14px medium truncated title, and a secondary "{n} chapter(s)" line. Outline rows
  use a mono 12px zero-padded index and a 14px truncated title. There is no drag, reorder, or
  delete control in v0.1.0.
- Editor column is at most 720px. The book-title eyebrow is 12px mono uppercase muted. The
  chapter title input is 32px bold with no drawn box; prose is an 18px regular textarea at 1.7
  line height, minimum 420px tall, no border, no resize handle, accent caret. The boxes above
  only mark input bounds.
- Status bar shows chapter words, book words, and the save state pushed right in mono 12px:
  "Saving" during queued writes, "Saved to this device" after the active chapter's latest
  write resolves, blank after switching chapters.

Optional notice banner, between the top bar and workspace:

```text
+----------------------------------------------------------------------------------------------+
| Manuscript copied to the clipboard.                                                   [ x ]  |
+----------------------------------------------------------------------------------------------+
```

It uses the accent-subtle fill, 14px text, and a dismiss button with `aria-label="Dismiss
message"`. One notice shows at a time and stays until dismissed or replaced.

| Other main-pane state | Main pane | Top bar |
| --- | --- | --- |
| Book open, no chapters | EmptyState "Start the first chapter", description "Add a chapter to your outline, then write here. Everything saves on this device.", primary "Add chapter" | "Export" still shown |
| No book, after loading | EmptyState "Write your next book" as in section 1 | Empty 96px actions area |
| Loading | Blank | Empty |

## 3. Export dialog

Opened by "Export" after the Markdown export resolves. Only Markdown exists in v0.1.0.

```text
+--------------------------------------------------------------------------------------------+
|::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::|
| :: +----------------------------------------------------------------------------------+ :: |
| :: | Export manuscript                                                          [ x ] | :: |
| :: |                                                                                  | :: |
| :: | Markdown file: the-quiet-launch.md                                               | :: |
| :: |   +----------------------------------------------------------------------------+   | :: |
| :: |   | # The Quiet Launch                                                         |   | :: |
| :: |   |                                                                            |   | :: |
| :: |   | ## The blank page                                                          |   | :: |
| :: |   |                                                                            |   | :: |
| :: |   | Every book starts with a silence. At first it is                           |   | :: |
| :: |   | only a page, blank except for the cursor.                                  |   | :: |
| :: |   |                                                                            |   | :: |
| :: |   | ## What readers need                                                       |   | :: |
| :: |   | ...                                                                        |   | :: |
| :: |   +----------------------------------------------------------------------------+   | :: |
| :: |                                                                                  | :: |
| :: |                                 [ Close ]  [ v Download .md ]  [ Copy markdown ] | :: |
| :: +----------------------------------------------------------------------------------+ :: |
|::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::|
+--------------------------------------------------------------------------------------------+
```

- The 45% primary-ink backdrop centers the dialog and does not close it on click. The dialog
  is `min(720px, 100%)` wide, caps at 85vh, and uses 24px padding, 12px radius, raised surface,
  subtle border, and one large shadow. Its `h2#export-title` is "Export manuscript".
- The 12px mono hint reads "Markdown file: {filename}", using the slugified filename from the
  exporter (shown as "the-quiet-launch.md"). The `pre` preview is focusable (`tabIndex=0`),
  12px mono, wrapped, with its own scroll area capped at 48vh, and shows the exact Markdown.
- Right-aligned actions in DOM order: ghost "Close", secondary "Download .md" with a 16px
  light download icon, primary "Copy markdown". The header X has `aria-label="Close export"`.
- Close paths are the X, "Close", and Escape pressed while focus is inside the dialog. No
  focus trap, initial focus move, or focus restore exists in v0.1.0.
- Copy and download leave the dialog open and write their outcome notice to the top banner
  behind this overlay, not inside the dialog.
- Planned for v0.3, not built: DOCX, EPUB, PDF, and cover export. Do not add format choices to
  this wireframe until those use cases exist.

## 4. Assistant placeholder

The 304px assistant pane appears in every v0.1.0 workspace state and never sends a request.

```text
+----------------------------------------+
| Assistant                       [v0.2] |
| +------------------------------------+ |
| |           (Sparkle icon)           | |
| |      AI help arrives in v0.2       | |
| |    Connect your own provider to    | |
| |   draft scenes, revise passages,   | |
| |    and build outlines. API keys    | |
| |     will stay on this device.      | |
| +------------------------------------+ |
+----------------------------------------+
```

- Header: "Assistant" in 14px bold and a "v0.2" pill (mono 12px, accent-subtle fill, subtle
  border, full radius). Body: compact EmptyState with a 24px light `Sparkle` in a 44px raised
  disc, 16px bold title, 14px secondary description, dashed subtle border, 12px radius, base
  fill, and 24px/16px padding. No action and no text field.
- The pane is `display: none` at 1080px and below, with no reopen control.
- Planned for v0.2, not built: provider connections (OpenAI, Anthropic, Google, OpenRouter,
  Ollama or local), streaming, OS keychain storage, and prompt controls. `AiProvider`,
  `OpenAiCompatibleProvider`, and `SuggestChapterDraft` exist in code, but no UI calls them and
  no API key is stored.

## 5. Narrow-width behavior

`max-width` media queries in `src/app/App.css` hide panes instead of reflowing them.

| Viewport width | Grid | Differences | Reachable in Tauri desktop |
| --- | --- | --- | --- |
| 1081px and wider | `276px minmax(0, 1fr) 304px` | Three panes, full brand name | Yes; 1280x800 default |
| 721px to 1080px | `232px minmax(0, 1fr)` | Assistant `display: none`; sidebar 232px | Yes; 960px minimum width |
| 720px and narrower | `minmax(0, 1fr)` | Sidebar and brand name hidden; editor padding 24px 16px 48px | Not by resize; browser preview or zoom only |

721px to 1080px:

```text
+------------------------------------------------------------------------------------+
| (feather) AuthorCraft      [          The Quiet Launch          ]      [ Export ]  |
+------------------------------------------------------------------------------------+
+-------------------------+----------------------------------------------------------+
| LIBRARY    [+ New book] |   THE QUIET LAUNCH                                       |
| > The Quiet Launch      |                                                          |
|   3 chapters            |   [ The blank page                    ]                  |
|                         |   Every book starts with a silence. At first it is       |
| OUTLINE  [+ Add chapter] |   only a page, blank except for the cursor.              |
| > 01  The blank page    |                                                          |
|   02  What readers need |   [assistant pane hidden at 1080px and below]            |
+-------------------------+----------------------------------------------------------+
+------------------------------------------------------------------------------------+
| 318 words in chapter   1204 words in book             Saved to this device         |
+------------------------------------------------------------------------------------+
```

The editor gains the space of the narrower sidebar and the hidden assistant. Nothing replaces
"Assistant" or its placeholder.

720px and narrower:

```text
+----------------------------------------------------------------------+
| (feather)  [          The Quiet Launch          ]   [ Export ]       |
+----------------------------------------------------------------------+
|  THE QUIET LAUNCH                                                    |
|                                                                      |
|  [ The blank page                    ]                               |
|                                                                      |
|  Every book starts with a silence. At first                          |
|  it is only a page, blank except for the                             |
|  cursor. Then a sentence arrives, and                                |
|  another follows it home.                                            |
|                                                                      |
|  [no library, no outline, no assistant:                              |
|   sidebar and assistant are display:none]                            |
+----------------------------------------------------------------------+
| 318 words in chapter  1204 words in book  Saved to this device       |
+----------------------------------------------------------------------+
```

- "AuthorCraft" is hidden; the 32px mark stays left, the book-title input fills the center,
  and "Export" stays right when a book is open.
- Sidebar, outline, and assistant leave both layout and the accessibility tree, with no menu
  or drawer. From an empty library, "New book" is still in the main EmptyState, and a book
  with no chapters still offers "Add chapter" there. Once a chapter is open at this width,
  there is no way to switch books or add a chapter.
- The export dialog fits: `min(720px, 100%)` inside a 24px padded backdrop, preview capped at
  48vh. Tauri's 960x640 minimum means this layout needs browser preview (`pnpm dev`) or page
  zoom that lowers the CSS viewport below 720px.

## 6. Not shown

Deleting books or chapters, chapter reordering, chapter status controls (`draft`, `revising`,
`done` exist in the domain without UI), SQLite, settings, key entry, live AI, DOCX/EPUB/PDF and
cover export, book bible, notes, search, and themes are roadmap items, not hidden v0.1.0 states.
See `docs/UI_COMPONENTS.md` for props and states and `docs/ACCESSIBILITY.md` for audit gaps.
