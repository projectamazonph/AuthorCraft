# AuthorCraft UX Writing

Status: current for v0.1.0. Last updated: December 2026.
Audience: anyone changing strings in `src/`, writing release notes, or documenting the app.
Companion documents: [`VOICE_GUIDE.md`](../VOICE_GUIDE.md) for repository-wide voice and bans,
[`docs/UI_COMPONENTS.md`](UI_COMPONENTS.md) for where each string appears.

## 1. Voice in the interface

UI copy is plain, warm, direct, and specific. It speaks to one author in the second person and
treats them as capable. The product does not joke, flatter, scold, or sell.

- Say what happened and what to do next.
- Prefer the concrete noun: "this device", "Markdown file", "chapter", "provider".
- Keep shipped copy in the present tense. Put future features in the future tense and name the
  release.
- Leave out words that add heat but no meaning: "just", "simply", "easily", "powerful",
  "magic".
- Do not use an em dash (U+2014) or en dash (U+2013). Use a period, comma, colon, or
  parentheses. See `VOICE_GUIDE.md`.
- Do not use a phrase from
  [`tools/eslint-plugin-no-ai-slop/banned-phrases.json`](../tools/eslint-plugin-no-ai-slop/banned-phrases.json).

## 2. Button and control labels

Rules:

1. A button label is three words or fewer. Count words separated by spaces; "Download .md" is
   two words, "Copy markdown" is two.
2. Start with a verb that names the action: "New book", "Add chapter", "Export".
3. Use sentence case. No trailing period, no exclamation mark.
4. Do not use "OK", "Submit", "Yes", "Click here", or "Learn more" when a specific verb exists.
5. An icon never replaces the label unless the control has an accessible name. Icon-only
   buttons use an `aria-label` of three words or fewer, starting with the action.

Shipped labels in v0.1.0:

| Visible label | Words | Where it appears | Variant |
| --- | --- | --- | --- |
| `New book` | 2 | Sidebar Library header; main empty state | Ghost; Primary |
| `Add chapter` | 2 | Sidebar Outline header; main no-chapter empty state | Ghost; Primary |
| `Export` | 1 | Top bar actions when a book is open | Primary |
| `Close` | 1 | Export dialog actions | Ghost |
| `Download .md` | 2 | Export dialog actions | Secondary |
| `Copy markdown` | 2 | Export dialog actions | Primary |
| `Close export` | 2 | `aria-label` on the dialog X button | Icon button |
| `Dismiss message` | 2 | `aria-label` on the notice banner X button | Icon button |

The primary action in a region is the action the author most likely wants next. Do not put two
primary buttons side by side. In the export dialog, "Copy markdown" is primary and
"Download .md" is secondary; both are supported outcomes, and the visual order communicates
the preferred path without hiding the other.

## 3. Short copy patterns

| Pattern | Shape | Shipped example |
| --- | --- | --- |
| Empty state | Imperative or factual title (2 to 5 words), one or two sentences of context, optional single action | "No chapters yet. Add the first one." with "Add chapter" |
| Placeholder | Short prompt or promise, sentence case | "Start writing. Every change saves to this device." |
| Save state | Present participle, then a located past-tense confirmation | "Saving", then "Saved to this device" |
| Outcome notice | Past-tense sentence naming the result | "Manuscript copied to the clipboard." |
| Blocked action | What is blocked, then how to finish manually | "Clipboard access is blocked. Select the text and copy it manually." |
| Entry header | Name the thing, no sentence | "Export manuscript" |
| Metadata hint | Label, colon, value | "Markdown file: {filename}" |
| Version pill | Lowercase `v` plus version | "v0.2" |
| Counts | Numeral plus singular or plural noun | "1 word in chapter", "0 words in book" |

Rules for empty states:

- The title names the situation or the next outcome. It does not apologize.
- The description says what will happen and where data goes. "Everything saves on this device."
  is better than "Don't worry, we've got you covered."
- One action at most. If the next step is not available, say so instead of offering a dead
  button.

Rules for notices and live regions:

- Write each notice so it still makes sense five minutes later, because the banner does not
  dismiss itself.
- Put the result first, then any fix. Do not use "Success!" or "Error!" prefixes.
- Keep them to two short sentences so a screen reader announcement finishes quickly.

## 4. Error message pattern: consequence plus action

Every user-facing error has two parts, usually one sentence each:

1. Consequence: what happened, or what is now true for the author and their work.
2. Action: what the author can do next, in the imperative, specific enough to follow.

Examples:

| Situation | Shipped message | Consequence | Action |
| --- | --- | --- | --- |
| Clipboard write rejected | "Clipboard access is blocked. Select the text and copy it manually." | Access is blocked | Select the text and copy it manually |
| File download failed in preview | "This preview cannot save files. Use Copy to move the manuscript into your editor." | Files cannot be saved here | Use Copy to move the manuscript |
| Unknown exception anywhere | "Something went wrong. Try again, and reload the app if the problem continues." | Something went wrong | Try again, then reload |

How `describeError` in `src/app/App.tsx` works: if the thrown value is an `Error` with a
non-empty message, that message is shown. Otherwise the fallback above is shown. Domain and use
case errors therefore own their user-facing wording and must follow the same pattern. A code
such as a save failure code belongs in the error object for tests and logs, not as the only text
on screen.

Guidelines for new errors:

- State the consequence in plain terms, including data impact when known: "This change did not
  save" or "The exported file may be incomplete". Do not say "Save failed" alone.
- Give one concrete action. If retrying is safe, say "Try again". If the author must free
  storage first, say that before "try again".
- Do not blame the author. Avoid "You entered invalid data", "Illegal value", "Bad request",
  and "Oops".
- Do not open with "Error:" or a raw code. A code may follow in parentheses for support, but
  never replace the explanation.
- Do not invent a cause you cannot observe. "Something went wrong" is honest when the cause is
  unknown; "The server is down" is not.
- If the app cannot fix a problem, point to the manual path that still works.
- Illustrative future storage error, not shipped copy: "This device is out of storage, so the
  chapter did not save. Free some space, then edit again." It names the consequence and a
  concrete next step without guessing at internals.

## 5. Shipped copy in v0.1.0

Use these exact strings when testing or updating adjacent UI. If a string changes, change this
table and the component tests in the same pull request.

| Location | Copy |
| --- | --- |
| Top bar, no book | "No book open" |
| Top bar, book title input | `aria-label` and placeholder "Book title" |
| Library empty | "No books yet. Start your first one." |
| Library row metadata | "{count} chapter" or "{count} chapters" |
| Outline, no active book | "Create or open a book to plan chapters." |
| Outline, book with no chapters | "No chapters yet. Add the first one." |
| Outline, chapter index | Zero-padded sequence: "01", "02", "03" |
| Editor opens | Eyebrow shows the active book title; chapter title and prose load |
| Chapter title placeholder | "Chapter title" |
| Prose placeholder | "Start writing. Every change saves to this device." |
| Main empty state, book with no chapters | Title "Start the first chapter"; description "Add a chapter to your outline, then write here. Everything saves on this device."; action "Add chapter" |
| Main empty state, no book | Title "Write your next book"; description "Create a book project to plan chapters, draft in a focused editor, and export a clean manuscript."; action "New book" |
| Assistant header | "Assistant" with version pill "v0.2" |
| Assistant placeholder | Title "AI help arrives in v0.2"; description "Connect your own provider to draft scenes, revise passages, and build outlines. API keys will stay on this device." |
| Status bar, no chapter | "No chapter open" |
| Status bar, chapter count | "{n} word in chapter" or "{n} words in chapter" |
| Status bar, book count | "{n} word in book" or "{n} words in book" (hidden until a book exists) |
| Status bar, save state | "Saving" while writes are pending; "Saved to this device" after the active chapter write completes; blank when idle |
| Export dialog title | "Export manuscript" |
| Export dialog filename hint | "Markdown file: {filename}" |
| Copy succeeded notice | "Manuscript copied to the clipboard." |
| Download succeeded notice | "Downloaded {filename}." |

The assistant description is the one place v0.1 copy speaks about future capability. "API keys
will stay on this device" uses future tense because key storage does not exist yet. Do not
tighten it to "API keys stay on this device" while the feature is still a placeholder.

Reading time is computed in the domain layer at 250 words per minute, but it is not shown in
the v0.1.0 interface. Do not document or test it as visible copy.

## 6. Planned copy for later releases

Everything in this section is planned, not built. When a feature ships, replace the planned
wording with copy that matches the real behavior, and move it into section 5.

| Release | Planned feature | Copy guardrail |
| --- | --- | --- |
| v0.2 | AI assistant with your own provider (OpenAI, Anthropic, Google, OpenRouter, Ollama or local) | Name the provider the author selected. Do not imply a default model is bundled. |
| v0.2 | Streaming drafts | State when generation is in progress and give a clear stop action. Do not fake streaming text in v0.1. |
| v0.2 | Keys in the OS keychain | Only after the keychain is wired may copy say keys are stored in the operating system keychain. Until then keep the future tense. |
| v0.2 | AI request errors | Use consequence plus action: for example, "The provider rejected this key. Check the key in Settings, then try again." Marked planned. |
| v0.3 | DOCX, EPUB, PDF, and cover export | Name the exact format in the label and dialog. Do not show format choices while only Markdown exists. |
| v0.4 | Book bible and notes | Describe them as planning references tied to the book, not as features that write for the author. |
| v1.0 | SQLite storage, signed installers, auto-update | Say "this device" until SQLite ships. Do not claim storage migration behavior that is not implemented. |

Candidate labels for planned surfaces, all unbuilt: "Connect provider", "Add API key", "Stop
generating", "Export EPUB", "Export DOCX", "Export PDF". Each is three words or fewer. They are
listed to keep future work consistent, not as commitments to final wording.

Deleting books or chapters and reordering chapters are not available in v0.1.0 even though the
repository port has a remove method. Do not write copy or docs that imply those UI controls
exist, and do not promise a release for them without a roadmap decision.

## 7. Plurals, numbers, and data

- Branch on the number instead of writing "(s)". The app does this for chapters and words.
- Keep zero and one correct: "0 words in chapter", "1 word in chapter", "2 words in chapter".
- Word counts are displayed as computed integers without separators in v0.1.0. If grouping is
  added later, use a locale-aware formatter and update this guide.
- Filenames come from the exporter's slugified title and are shown as returned. Do not wrap the
  filename in quotes; the colon in "Markdown file: {filename}" is enough.
- Version pills use the lowercase form: "v0.2". Package and release version strings use
  "0.1.0".
- Do not label the save state "Synced", "Backed up", or "Cloud saved". Storage is local, under
  the browser storage key `authorcraft.library.v1`. There is no account or sync.

## 8. Accessibility and copy

- Accessible names for icon-only controls live in `aria-label` and start with the action:
  "Dismiss message", "Close export". Visible labels and accessible names must match when both
  exist; do not add a different `aria-label` over a text button.
- Inputs use `aria-label` ("Book title", "Chapter title", "Chapter text") because the visible
  label is a placeholder. Placeholders disappear when typing, so never rely on them as the only
  name for an assistive technology user.
- Status text is announced through live regions. Keep "Saving" and "Saved to this device" short
  and distinct. Do not add decorative exclamation marks that read poorly aloud.
- Error wording must not depend on color. Mention what happened in words, not "the field turned
  red".
- Link text and button text describe their destination or result out of context, since screen
  reader users often navigate by a list of links and buttons. "Download .md" passes; "Click
  here" fails.
- When the export dialog is open, copy or download feedback currently lands in the top notice
  banner behind the dialog overlay. Treat that as a known interface gap, tracked in
  `docs/ACCESSIBILITY.md`, and avoid adding more feedback paths that depend on it.

## 9. Review checklist

- Buttons are three words or fewer, verb first, sentence case, no period.
- Each error states the consequence and then a specific action, with no blame.
- Empty states have a short title, one or two sentences, and at most one action.
- Exclamation marks, "Oops", "just", "simply", and praise words are absent.
- No em dash (U+2014), en dash (U+2013), emoji, or phrase from the banned JSON file.
- Shipped strings match section 5 and the component tests.
- Planned features use future or "planned" wording and name the release when known.
- Counts read correctly at 0, 1, and many.
- Screen reader names are present for icon-only controls and are not duplicated over text.
