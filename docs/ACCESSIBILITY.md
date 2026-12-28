# AuthorCraft Accessibility

Status: audit baseline for v0.1.0. Last updated: December 2026.
This document records what the shipped code does, where it falls short of WCAG 2.2 AA intent,
and what to check before claiming conformance. It is a source and style review, not a
certification. The v1.0 roadmap includes a formal accessibility audit; no axe, Pa11y, or
screen-reader regression suite exists in v0.1.0.

Relevant files: `src/app/App.tsx`, `src/app/App.css`, `src/components/Button.tsx`,
`src/components/EmptyState.tsx`, `src/styles/global.css`, `index.html`.

## 1. Keyboard map

The app installs no global shortcut handler. Focus moves through native controls in DOM order:
top bar, notice banner, sidebar, editor, and the export dialog when present. The assistant pane
has no focusable controls in v0.1.0.

| Context | Key | Result |
| --- | --- | --- |
| Anywhere | `Tab` | Moves to the next focusable control in DOM order |
| Anywhere | `Shift+Tab` | Moves to the previous focusable control |
| Book title input | `Enter` | Blurs the field, which commits the trimmed title; blank restores the stored title |
| Book title input | `Tab` | Blurs and commits, then moves focus to the next control (Export when present) |
| Chapter title input | Typing | Saves non-blank changes through the save queue; blank is not saved |
| Chapter title input | `Enter` | Native single-line input behavior; no commit handler is attached |
| Chapter title input | `Tab` | Blurs; a blank draft restores the stored title; focus moves to prose |
| Prose textarea | `Enter` | Inserts a newline |
| Prose textarea | `Tab` | Leaves the editor and moves to the next control; it does not insert a tab |
| Buttons, book rows, chapter rows | `Enter` or `Space` | Activates the focused native button |
| Book and chapter lists | `ArrowUp`, `ArrowDown` | No effect on selection; every row is its own Tab stop |
| Export dialog, focus inside `.ac-dialog` | `Escape` | Closes the dialog by setting `exportResult` to null |
| Export dialog, focus outside `.ac-dialog` | `Escape` | No effect, because the handler is on the dialog element and focus is not trapped |
| Export preview (`pre`) | Arrow keys, `PageUp`, `PageDown` | Scrolls the preview when it has overflow and focus |
| Notice banner | `Escape` | No effect; dismiss with the close button or by activating an action that clears it |
| Whole app | `Ctrl+S` or similar | No app shortcut; every edit already saves on change |

There is no keyboard path to delete a book or chapter, reorder chapters, or open a hidden pane
at narrow widths. Those features do not exist in the v0.1.0 UI.

## 2. Focus handling

- Global `:focus-visible` in `src/styles/global.css` draws a 2px solid accent outline with a 2px
  offset. This is the only authored focus style.
- `.ac-chapter-title` and `.ac-prose` remove the outline only for `:focus:not(:focus-visible)`.
  Pointer focus stays quiet; keyboard focus keeps the global visible outline.
- Selecting a book or chapter leaves focus on the row that was activated. The editor content
  swaps in place without moving focus or announcing the change.
- "New book" and "Add chapter" leave focus on the activator while the new book or chapter loads
  into the editor. Focus does not move to the new chapter title.
- Opening the export dialog does not move focus into it. Focus stays on the "Export" Button
  behind the overlay. There is no focus trap, no `inert` or `aria-hidden` on background
  regions, and no focus restoration on close. After closing with the X, "Close", or Escape, the
  focused control has been removed, so most browsers fall back to the document body instead of
  returning focus to "Export".
- The export dialog is last in DOM order, after the status bar. With no trap, `Shift+Tab` from
  the dialog header can reach the editor or sidebar behind it, and `Tab` past the last dialog
  action leaves the document. `aria-modal="true"` tells assistive technology the rest is inert
  while the visual and keyboard behavior does not enforce that.
- Dismissing the notice removes the focused close button. Focus is not restored to a sensible
  neighbor.
- The save live region is a status span, never focused. The notice close button is focusable;
  the disabled "New book" Button during loading is not.

## 3. ARIA, landmarks, and semantics

| Element | Semantics in the shipped DOM | Notes |
| --- | --- | --- |
| Document | `<html lang="en">`, `<title>AuthorCraft</title>` | Language and title are set in `index.html` |
| App shell | `div.ac-app` | No landmark itself |
| Top bar | `header.ac-topbar` | Banner landmark because it is not nested in a sectioning element |
| Notice | `div.ac-notice` with `role="status"` | Implicit polite live region; inserted with its text; close button has `aria-label="Dismiss message"` |
| Sidebar | `aside.ac-sidebar` with `aria-label="Library and outline"` | Complementary landmark with a name |
| Active rows | `aria-current="true"` on the open book and open chapter buttons | Marks the current item programmatically; visual cue is accent-subtle fill and accent border |
| Editor | `main.ac-editor-pane` | Main landmark; holds either the editor form or an empty state |
| Chapter fields | `input aria-label="Chapter title"`, `textarea aria-label="Chapter text"` | Accessible names are present; visible labels are placeholders only |
| Empty states | `h2`, `<p>`, optional action wrapper | Icon wrapper is `aria-hidden="true"`; block has no live role |
| Assistant | `aside.ac-assistant` with `aria-label="Assistant"` | Complementary landmark; version pill is plain text |
| Status bar | `footer.ac-statusbar` | Contentinfo landmark; visible counts are plain text |
| Save state | `span.ac-statusbar__save` with `aria-live="polite"` | Announces "Saving" and "Saved to this device" as text changes |
| Export overlay | `div.ac-dialog-backdrop` with `role="presentation"` | No click handler; purely visual dimmer |
| Export dialog | `div.ac-dialog` with `role="dialog"`, `aria-modal="true"`, `aria-labelledby="export-title"` | Accessible name comes from the `h2` "Export manuscript" |
| Preview | `pre.ac-dialog__preview` with `tabIndex={0}` | Focusable scroll region; no accessible name or description |
| Icons | Decorative wrappers use `aria-hidden="true"` in Button, EmptyState, and the brand mark | Icon-only close buttons carry `aria-label`; Phosphor glyphs are not announced separately |

Observations:

- There is no `h1`. The sidebar region headings, assistant heading, empty-state titles, and
  dialog title are all `h2`. The hierarchy is flat but not skipped; heading navigation still
  reaches each section.
- Focused inputs use `aria-label` with no visible `<label>`. That gives assistive technology a
  name, while sighted users rely on placeholder text that disappears while typing.
- The loading state has no status text, no spinner, and no `aria-busy`. The main pane is blank
  until loading finishes and "New book" is disabled with no explanation.
- The dialog has no `aria-describedby` tying it to the filename hint or preview. The
  `aria-labelledby` title is enough for a name, but not for instructions.
- Copy and download feedback is rendered in the notice banner outside the dialog. The banner
  stays visually behind the overlay and outside the modal's accessible subtree, so some screen
  reader users may not hear it while the dialog is open.

## 4. Color contrast notes

Ratios below are computed from the token hex values with the WCAG relative luminance formula
and rounded to two decimals. AA thresholds: 4.5:1 for normal text, 3:1 for large text (24px
regular or about 18.66px bold and larger), and 3:1 for focus indicators, control boundaries,
and other non-text information. Tokens are defined in `DESIGN_SYSTEM.md`.

| Pair (foreground on background) | Ratio | Verdict and use |
| --- | --- | --- |
| Primary `#1A1A1A` on base `#FAF7F2` | 16.29:1 | Passes AAA; body and headings on the editor canvas |
| Primary on raised `#FFFFFF` | 17.40:1 | Passes AAA; top bar, sidebar, dialog ink |
| Primary on sunken `#F0EBE3` | 14.67:1 | Passes AAA; hover fill |
| Primary on accent `#FF6B35` | 6.14:1 | Passes AA; primary button label at rest |
| Primary on accent hover `#E55A28` | 4.83:1 | Passes AA; primary button label on hover |
| Primary on accent subtle `#FFE4D9` | 14.38:1 | Passes AAA; active rows, notice banner |
| Secondary `#5C5C5C` on base / raised / sunken | 6.26 / 6.69 / 5.64:1 | Passes AA; hints, helper copy, ghost labels |
| Muted `#8A8A8A` on base | 3.23:1 | Fails 4.5:1 for normal text; used for placeholders and eyebrows |
| Muted on raised | 3.45:1 | Fails 4.5:1; sidebar section labels and hints |
| Muted on sunken / accent subtle | 2.91 / 2.85:1 | Fails 4.5:1; do not use for essential copy |
| Inverse `#FFFFFF` on accent | 2.84:1 | Fails text AA; do not use white text on the accent fill |
| Success `#2E7D4F` on raised | 5.05:1 | Passes AA; "Saved to this device" text in the status bar |
| Success on base / sunken | 4.72 / 4.25:1 | Base passes AA; sunken fails normal text |
| Warning `#B45309`, danger `#B91C1C`, info `#1E5A8A` on raised | 5.02 / 6.47 / 7.28:1 | Pass AA; reserved, not used in v0.1.0 CSS |
| Accent `#FF6B35` against base / raised / sunken | 2.65 / 2.84 / 2.39:1 | Fails 3:1 non-text threshold; used for the focus outline |
| Border subtle `#E5E0D7` against base / raised | 1.23 / 1.31:1 | Fails 3:1; separators, secondary button border, dialog border |
| Raised white against base | 1.07:1 | Fails 3:1; secondary button fill barely separates from the page |

What passes and what does not:

- Body ink, secondary text, status text on raised white, and primary button labels clear AA.
- Muted text is a real gap. It carries sidebar hints, empty-state eyebrows, the book-title
  placeholder, the brand-adjacent "No book open" placeholder, and uppercase section labels.
  Placeholders and required helper text need 4.5:1.
- The accent focus outline is below 3:1 on every light surface it surrounds. A keyboard user who
  can distinguish the orange ring still gets less contrast than WCAG 2.2 requires.
- Control boundaries are faint: primary buttons rely on an accent fill at 2.65:1 against base,
  secondary buttons use a 1.31:1 border around white on a near-white surface, and chapter title
  and prose inputs are borderless by design. The text labels identify the actions, so this is
  not a color-only failure, but low-vision users get weak affordance cues.
- Active rows do not rely on color alone for assistive technology because `aria-current="true"`
  is present. Visually, the accent-subtle fill plus border is subtle; the border against the
  fill is 2.34:1.
- Disabled buttons are exempt from contrast minimums, but `opacity: 0.5` makes "New book"
  during loading very faint. Avoid long disabled waits.

## 5. Reduced motion and timing

- Motion is limited to 120ms color transitions on buttons, list rows, and the book-title field.
  No keyframes, animation library, parallax, auto-playing media, or flashing content ship.
- `src/styles/global.css` includes a `prefers-reduced-motion: reduce` block that sets
  `animation-duration: 0.01ms`, `animation-iteration-count: 1`, `transition-duration: 0.01ms`,
  and `scroll-behavior: auto` on all elements and pseudo-elements. State changes still occur,
  just immediately.
- No state is conveyed by motion alone. Save state, active rows, and dialog presence all have
  static text or position cues.
- Future streaming AI output in v0.2 and progress indicators must keep this media query
  effective and must not autoplay motion that the author cannot pause.

## 6. Zoom, reflow, and target size

- At 1080px and below, the assistant pane is hidden. At 720px and below, the sidebar is hidden
  and the brand name collapses to the mark. Hidden panes use `display: none`, so they also
  vanish for screen readers.
- There is no drawer, menu, or toggle for the hidden library, outline, or assistant. At 720px
  and below an author cannot switch books or add chapters from the sidebar once a book has a
  chapter; only empty-state actions may remain reachable.
- The Tauri window has a 960px minimum width, so the sidebar breakpoint at 720px is only
  reachable in a browser preview or with page zoom that lowers the CSS viewport width. At 200%
  zoom a 960px window can fall below 720 CSS px and trigger the hidden-sidebar layout, so this
  matters inside the desktop app too. Audit zoom manually before v1.0.
- The export dialog uses `width: min(720px, 100%)` inside a 24px padded grid, so it shrinks
  with the viewport. The preview scrolls inside its 48vh cap.
- Approximate target boxes: primary and secondary Buttons are about 35px tall, ghost Buttons
  about 27px, the notice close button 22px square, and the dialog close button 24px square.
  The notice close is below the 24px base target and all are below the 44px enhanced target;
  the 24px spacing exception may apply because controls are not adjacent. Verify by pointer
  and touch testing rather than assuming.

## 7. Audit checklist

Run this list for every accessibility-related change and fully before v1.0.

Keyboard and focus:

- [ ] Complete every v0.1 task with keyboard only: create book, rename book, add chapter,
      edit title and prose, open export, scroll preview, copy, download, close dialog.
- [ ] Visible focus appears on every interactive control and is not clipped.
- [ ] Export dialog moves focus to its title or first control, traps `Tab`, closes on `Escape`,
      makes the background inert, and returns focus to "Export".
- [ ] Dismissing the notice returns focus to a logical control.
- [ ] No keyboard trap exists; hidden panes have a keyboard reachable alternative.
- [ ] Status messages, errors, and save state are announced without being chatty.

Screen reader and semantics:

- [ ] Verify landmarks and heading order with NVDA or Narrator on Windows (WebView2), and with
      VoiceOver or Orca on other targets.
- [ ] Confirm dialog name and role, current-row state, input names, and live region behavior.
- [ ] Confirm copy and download outcomes inside the dialog are announced and visible.
- [ ] Add an `h1` or equivalent page title and re-check heading navigation.
- [ ] Check reading order when the notice banner appears and disappears.

Visual:

- [ ] Recompute contrast after any token change: primary, secondary, muted, status, focus,
      borders, disabled states, selection highlight.
- [ ] Raise or re-scope muted text, the focus outline, and control boundaries, then retest.
- [ ] Test at 200% and 400% zoom and at 320 CSS px width; confirm no lost functionality.
- [ ] Test Windows High Contrast and forced-colors mode; confirm outlines and icons survive.
- [ ] Confirm text spacing overrides (WCAG 1.4.12) do not clip buttons, tabs, or the dialog.

Motion and content:

- [ ] Emulate `prefers-reduced-motion: reduce` and confirm no functional change beyond instant
      transitions.
- [ ] Check new copy against `VOICE_GUIDE.md`, `UX_WRITING.md`, and the banned phrase JSON.
- [ ] Errors state the consequence and next action without blame.

Automation:

- [ ] Keep `pnpm lint`, `pnpm lint:css`, `pnpm typecheck`, `pnpm test`, and `pnpm build` green.
- [ ] Add axe checks to component and Playwright tests as part of the v1.0 audit. None exist
      in v0.1.0, so do not cite a green test run as accessibility proof.

## 8. Known gaps

| ID | Area | Gap | Evidence | Target |
| --- | --- | --- | --- | --- |
| A11Y-01 | Dialog focus | No initial focus, trap, inert background, or focus restore; `Escape` only works while focus is inside the dialog | `App.tsx` dialog markup and `onKeyDown`; no focus effect | v1.0 audit |
| A11Y-02 | Dialog feedback | Copy and download notices render in the top banner behind the overlay, outside the dialog | `handleCopy` and `handleDownload` set `notice`; dialog remains open | v1.0 audit |
| A11Y-03 | Focus contrast | Accent outline is 2.39 to 2.84:1 against light surfaces, below 3:1 | `global.css` `:focus-visible`; token values | v1.0 audit |
| A11Y-04 | Text contrast | Muted text is 2.85 to 3.45:1 on surfaces and carries hints, labels, and placeholders | `App.css` muted usages; contrast table above | v1.0 audit |
| A11Y-05 | Control boundaries | Subtle borders are 1.11 to 1.31:1; secondary buttons separate from base at 1.07:1; editor fields are borderless | `App.css` button, dialog, input, and column rules | v1.0 audit |
| A11Y-06 | Responsive access | Assistant is hidden at 1080px and below; sidebar is hidden at 720px and below with no toggle or drawer | Media queries at the end of `App.css` | v1.0 |
| A11Y-07 | Heading hierarchy | No `h1`; all region and empty-state titles are `h2` | `App.tsx`, `EmptyState.tsx` | v1.0 |
| A11Y-08 | Loading state | Initial load shows no text or busy state; main pane is blank and "New book" is disabled without explanation | `loading` branches in `App.tsx` | v1.0 |
| A11Y-09 | Target size | Notice close is 22px square; dialog close is 24px; buttons are about 27 to 35px tall, below 44px enhanced guidance | Padding and icon sizes in `App.css` | v1.0 |
| A11Y-10 | Test coverage | No automated accessibility checks or documented screen reader pass exist for v0.1.0 | `package.json` scripts; test files | v1.0 audit |
