# AuthorCraft UI Components

Status: current for v0.1.0. Last updated: December 2026.
Values come from [`DESIGN_SYSTEM.md`](../DESIGN_SYSTEM.md) and
`tokens/authorcraft.tokens.json`. Layout sketches are in [`UI_WIREFRAMES.md`](UI_WIREFRAMES.md);
audit gaps are in [`ACCESSIBILITY.md`](ACCESSIBILITY.md).

Shared primitives live in `src/components/`. Layout regions, the notice banner, icon buttons,
and the export dialog are inline in `src/app/App.tsx` with styles in `src/app/App.css`. Both
the extracted primitives and the inline regions are contracts below.

## 1. Button

File: `src/components/Button.tsx`. Exports: `ButtonVariant` (`primary`, `secondary`, `ghost`),
`ButtonProps`, and `Button`.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `variant` | `'primary' \| 'secondary' \| 'ghost'` | `'secondary'` | Adds `ac-button--{variant}` |
| `icon` | `ReactNode` | none | Rendered before the label inside `.ac-button__icon` with `aria-hidden="true"` |
| `children` | `ReactNode` | required | Visible label inside a `<span>` |
| `className` | `string` | none | Appended after base and variant classes |
| `type` | native button type | `'button'` | Default prevents accidental form submission |
| other attributes | `ButtonHTMLAttributes` | none | `onClick`, `disabled`, `aria-*`, `data-*` pass through `...rest` |

`Button` renders a native `<button>`. It has no `asChild`, `href`, size, loading, or icon-only
mode. Icon-only controls use a raw `<button>` with `aria-label`, as the notice and dialog close
buttons do. Label rule: verb first, three words or fewer, sentence case, no trailing period.

| Property | Value |
| --- | --- |
| Layout and padding | `inline-flex`, center aligned, 8px gap, no wrap; padding 8px 12px, ghost 4px 8px |
| Border and radius | 1px solid (transparent ghost, accent primary, subtle secondary); radius 8px |
| Type and motion | Body family, 14px, weight 500, line height 1.2; colors transition at 120ms standard |
| Focus | Global `:focus-visible`: 2px solid accent outline, 2px offset |
| Disabled | `opacity: 0.5`, `cursor: not-allowed`; hover rules exclude disabled buttons |

| Variant | Default | Hover (not disabled) | Role |
| --- | --- | --- | --- |
| `primary` | Accent base fill and border, primary ink text | Accent hover fill and border, primary ink text | Single main action in a region |
| `secondary` | Raised white fill, subtle border, primary ink text | Border becomes strong ink; fill and text stay | Alternate action beside a primary |
| `ghost` | Transparent fill, secondary text, compact padding | Sunken fill, primary ink text | Low-emphasis create or dismiss |

| State | Behavior |
| --- | --- |
| Default, hover | Native button; hover changes variant colors as above |
| Focus-visible | 2px accent outline, 2px offset, from the global rule |
| Active or pressed | No custom style and no selected variant; browser default only |
| Disabled | Native `disabled`, removed from tab order, 50% opacity; no tooltip or reason |
| Loading or busy | Not implemented; no spinner, no `aria-busy` handling |

Shipped instances:

- Top bar: primary `Export` with a 16px light `Export` icon.
- Sidebar: ghost `New book` and `Add chapter` with 14px light `Plus` icons.
- Main empty states: primary `New book` and `Add chapter` with 16px light `Plus` icons.
- Export dialog: ghost `Close`; secondary `Download .md` with a 16px light `Download` icon;
  primary `Copy markdown`.

Accessibility: the visible label is the accessible name, so do not add a different
`aria-label`. Icons are always decorative and hidden by the wrapper. `disabled` is used only
for "New book" while stored books load; it gives no reason, so use it only for short waits. Do
not nest interactive elements inside `children`. Button copy follows
[`UX_WRITING.md`](UX_WRITING.md).

## 2. EmptyState

File: `src/components/EmptyState.tsx`. Exports: `EmptyStateProps`, `EmptyState`.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `icon` | `ReactNode` | required | Phosphor icon, light weight; wrapper has `aria-hidden="true"` |
| `title` | `string` | required | Rendered as `<h2 class="ac-empty__title">` |
| `description` | `string` | required | Rendered as `<p class="ac-empty__description">` |
| `action` | `ReactNode` | none | Rendered in `.ac-empty__action`; normally one `Button` |
| `tone` | `'default' \| 'compact'` | `'default'` | Adds `ac-empty--default` or `ac-empty--compact` |

| Property | Default tone | Compact tone |
| --- | --- | --- |
| Placement | Centered with `margin: auto`; `max-width: 420px`; centered text | Top margin 16px, fills parent width |
| Box | 32px 16px padding; no border or fill | 24px 16px padding; 1px dashed subtle border; 12px radius; base fill |
| Icon disc | 56px circle, accent-subtle fill, primary ink icon | 44px circle, raised white fill |
| Title | Display family, 24px, weight 700, line height 1.2, `-0.01em` tracking | 16px, weight 700, same line height |
| Description and action | 14px, line height 1.5, secondary text; action has 8px top margin | Same |

Shipped instances:

- Main, no book after loading: `BookOpenText` 32px light, title "Write your next book",
  description "Create a book project to plan chapters, draft in a focused editor, and export a
  clean manuscript.", action is a primary "New book" Button.
- Main, book with no chapters: `BookOpenText` 32px light, title "Start the first chapter",
  description "Add a chapter to your outline, then write here. Everything saves on this
  device.", action is a primary "Add chapter" Button.
- Assistant, always in v0.1: compact tone, `Sparkle` 24px light, title "AI help arrives in
  v0.2", description "Connect your own provider to draft scenes, revise passages, and build
  outlines. API keys will stay on this device.", no action.

Behavior and accessibility: `EmptyState` is static with no hover, focus, loading, or error
state of its own; an action Button owns the only interactive state. The title is always `h2`,
and the block is not a live region. Supply at most one action, and omit `action` when no step is
available instead of rendering a disabled control. The icon is decorative; never put required
information only in it. Compact tone keeps the same DOM and changes only CSS.

## 3. Layout regions

`App` is a full-height flex column: top bar, optional notice, workspace grid, status bar, then
the optional export overlay. `.ac-app` sets `height: 100vh` and `overflow: hidden`; inner panes
scroll, not the page.

| Region | Element and landmark | Key styles | Contents |
| --- | --- | --- | --- |
| Top bar | `header.ac-topbar` | 12px 16px padding, 16px gap, raised surface, 1px bottom border | Brand, book-title field or placeholder, 96px minimum actions area |
| Notice | `div.ac-notice`, `role="status"` | 8px 16px padding, accent-subtle fill, 1px bottom border, 14px text | One message plus close button, only while `notice` is set |
| Workspace | `div.ac-workspace` | Grid `276px minmax(0, 1fr) 304px`, `min-height: 0` | Sidebar, editor pane, assistant pane |
| Sidebar | `aside.ac-sidebar`, `aria-label="Library and outline"` | 276px wide, raised, right border, vertical scroll, 16px 12px padding, 24px section gap | Library then Outline |
| Editor pane | `main.ac-editor-pane` | Base surface, vertical scroll, 32px 32px 64px padding, centered children | 720px editor column or main EmptyState |
| Assistant pane | `aside.ac-assistant`, `aria-label="Assistant"` | 304px wide, raised, left border, vertical scroll, 16px padding | Header and compact EmptyState; hidden at 1080px and below |
| Status bar | `footer.ac-statusbar` | Raised, top border, 8px 16px padding, 16px gap, 12px mono secondary text | Chapter words, book words, save state pushed right |
| Backdrop | `div.ac-dialog-backdrop`, `role="presentation"` | Fixed inset 0, z-index 10, centered grid, 24px padding, 45% primary-ink dim | Wraps the dialog while `exportResult` is set |

### Top bar and notice

- Brand mark: 32px square, 8px radius, primary ink fill, accent `Feather` at 18px light,
  `aria-hidden`. Brand name is 18px bold display type.
- The book-title input has `aria-label="Book title"`. It commits on blur or Enter (Enter blurs),
  restores the stored title when the draft is blank, and skips the update when the trimmed
  title is unchanged. With no active book, a muted span reads "No book open".
- The primary "Export" Button appears only with an active book. Exporting has no spinner or
  disabled state; success opens the dialog, failure sets the notice.
- The notice shows one string at a time, replaces it on a new notice, never auto-dismisses, and
  clears on close. It is a flex row with a raw `<button class="ac-notice__close">` carrying
  `aria-label="Dismiss message"` and a 14px light `X`. `role="status"` makes it a polite live
  region. Copy and download notices from the export dialog appear here behind the overlay.

### Sidebar

- Library header: `h2` "Library" (12px bold uppercase, muted, 0.08em tracking) and ghost
  "New book" (`Plus` 14px), disabled while `loading` is true.
- Library body: with no books after loading, the hint is "No books yet. Start your first one."
  While loading with no books the list is empty with no spinner. Each book is a list button
  with `aria-current="true"` when active, a 14px medium truncated title, and a 12px secondary
  "{n} chapter(s)" line.
- Outline header: `h2` "Outline" and, only with an active book, ghost "Add chapter" (`Plus`
  14px). With no active book the hint is "Create or open a book to plan chapters." With no
  chapters it is "No chapters yet. Add the first one." Otherwise an ordered list shows
  buttons with `aria-current="true"` on the open chapter, a 12px mono index padded to two
  digits, and a 14px truncated title.
- Active rows use accent-subtle fill and accent border; hover uses sunken fill. Rows have 8px
  radius and 8px 12px padding.

### Editor pane

- `.ac-editor` is at most 720px wide with a 12px gap. The eyebrow is the active book title in
  12px mono uppercase muted text.
- Chapter title: `<input aria-label="Chapter title">`, placeholder "Chapter title", 32px bold,
  line height 1.2, no border or fill. Non-blank changes queue a save; blank is not saved, and
  blur on a blank field restores the stored title.
- Prose: `<textarea aria-label="Chapter text">`, placeholder "Start writing. Every change
  saves to this device.", `spellCheck`, 18px body type, line height 1.7, 420px minimum height,
  no resize handle, accent caret, no border or fill. Every change queues a save.
- Pointer focus removes the outline through `:focus:not(:focus-visible)`; keyboard focus keeps
  the global outline. A book with no chapter shows the "Start the first chapter" EmptyState; no
  book after loading shows "Write your next book"; during initial load the pane is blank.

### Assistant pane and status bar

- Assistant header: `h2` "Assistant" at 14px bold and a "v0.2" pill (accent-subtle fill,
  subtle border, full radius, 12px mono). Body is the compact EmptyState. No input, settings
  link, or live AI call exists. The pane is hidden at 1080px and below.
- Status bar spans: "{n} word(s) in chapter" or "No chapter open"; "{n} word(s) in book" or
  empty with no book; `.ac-statusbar__save` (`aria-live="polite"`, right-aligned, success
  color) shows "Saving", then "Saved to this device" for the active chapter, or empty when
  idle. Switching chapters resets it to idle. Counts use the live draft plus saved text from
  other chapters; reading time (250 wpm) exists only in the domain layer.

### Responsive behavior

| Viewport | Workspace columns | Changes |
| --- | --- | --- |
| 1081px and wider | 276px / flexible / 304px | Full three-pane workspace |
| 721px to 1080px | 232px / flexible | Assistant pane hidden; sidebar 232px |
| 720px and narrower | Flexible single column | Sidebar and brand name hidden; brand mark remains; editor padding 24px 16px 48px |

The Tauri minimum width is 960px, so only the first two rows are reachable by resizing the
desktop window; the 720px breakpoint needs browser preview or page zoom. Hidden panes have no
reopen control. Both gaps are recorded in `ACCESSIBILITY.md`.

## 4. Export dialog

The export dialog is not a separate component in v0.1.0. It renders at the end of `App` when
`exportResult` is non-null. `exportResult` comes from `ExportBook` for format `markdown` and
carries `content`, `filename`, and `mimeType`.

| Piece | Implementation | Behavior |
| --- | --- | --- |
| Open | "Export" calls `ExportBook.execute({ bookId, format: 'markdown' })` | Clears the notice; sets `exportResult` on success, notice on failure |
| Backdrop | `.ac-dialog-backdrop`, `role="presentation"` | Dims with 45% primary ink via `color-mix`; centered; clicking does nothing |
| Dialog | `.ac-dialog`, `role="dialog"`, `aria-modal="true"`, `aria-labelledby="export-title"` | `min(720px, 100%)` wide, 85vh max height, 24px padding, 12px radius, raised, subtle border, one large shadow, 12px gap |
| Header | `h2#export-title` "Export manuscript" and raw `.ac-iconbutton` | Title 24px bold; X has `aria-label="Close export"`, 16px light icon, 4px padding (24px target) |
| Hint | `p.ac-dialog__hint` | 12px mono secondary: "Markdown file: {filename}" |
| Preview | `pre.ac-dialog__preview`, `tabIndex={0}` | 12px mono at 1.5 line height, base fill, subtle border, 8px radius, 16px padding, pre-wrap and break-word, scrolls at 48vh max |
| Actions | `.ac-dialog__actions`, flex end, 8px gap | Ghost "Close"; secondary "Download .md" with 16px light `Download`; primary "Copy markdown" |
| Close | Header X, "Close", Escape key | X and Close set `exportResult` to null; Escape works only when the key event starts inside `.ac-dialog` |

Actions and feedback:

- "Download .md" builds a `Blob` from `content` and `mimeType`, creates and clicks a temporary
  anchor with `download = filename`, removes it, and revokes the object URL. Success sets
  "Downloaded {filename}." Failure sets "This preview cannot save files. Use Copy to move the
  manuscript into your editor."
- "Copy markdown" calls `navigator.clipboard.writeText(content)`. Success sets "Manuscript
  copied to the clipboard." Failure sets "Clipboard access is blocked. Select the text and
  copy it manually."
- Neither action closes the dialog or shows a message inside it; the notice lands in the top
  banner behind the overlay. Screen reader users may hear the status region, sighted users see
  no in-dialog confirmation. This is a v1.0 audit item.
- Format selection, DOCX, EPUB, PDF, cover export, and save-to-path dialogs are not built.

Accessibility gaps: the dialog declares `aria-modal="true"` and an accessible name, but does
not move focus in on open, trap Tab, make the background inert, or restore focus to "Export" on
close. Escape is handled only on the dialog element. Clicking the backdrop does not close it;
decide that behavior explicitly before changing it. See `ACCESSIBILITY.md` for the full list.

## 5. Conventions for new UI

1. Use tokens for every value that has one. No hex, gradients, blur, or backdrop filters.
2. Use `Button` variants as specified and labels of three words or fewer. Icon-only buttons
   need an `aria-label` that starts with the action.
3. Use `EmptyState` for empty regions, not loading. Give it a real title, one or two sentences,
   and at most one action.
4. Keep headings logical. `App` uses only `h2` today; a future shell should add an `h1`.
5. Every new interactive element needs native keyboard behavior and a visible `:focus-visible`
   state. Do not remove outlines without a replacement that meets contrast.
6. Put feedback next to the control that caused it; do not repeat the behind-the-overlay notice
   pattern. Label every control: visible text where possible, `aria-label` when not.
7. Follow [`UX_WRITING.md`](UX_WRITING.md) and [`VOICE_GUIDE.md`](../VOICE_GUIDE.md), add tests
   in the same change, and run `pnpm check`.
