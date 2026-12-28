# AuthorCraft Voice Guide

Status: current for v0.1.0. Last updated: December 2026.
Applies to product UI copy, error messages, documentation, release notes, and code comments
that people read. Repository: github.com/projectamazonph/AuthorCraft.

Tagline: "Write the book you keep meaning to write."

## 1. Voice

AuthorCraft talks to an author who is already capable and already busy. The voice is plain,
warm, direct, and calm. It sounds like a careful editor, not a salesperson and not a mascot.

- The author is the subject. The product is the tool: "Add a chapter to your outline, then
  write here." Not "AuthorCraft lets you add chapters."
- Say what is true now. If a feature is planned, name the version and use future or planned
  wording. Never describe a roadmap item as shipped.
- Prefer concrete nouns and verbs over adjectives. "Every change saves to this device" beats
  praise about saving.
- Be brief without being cold. Complete sentences are good. Padding is not.
- Never blame the author, and never make the product sound clever at their expense.

Examples of the voice in shipped copy:

| Shipped copy | Why it works |
| --- | --- |
| "No books yet. Start your first one." | Short, neutral statement plus an invitation |
| "Every change saves to this device." | Specific about where data goes and what the author must do |
| "Saved to this device" | Names the location instead of a vague "Saved" |
| "AI help arrives in v0.2." | Honest about timing; no fake assistant |
| "Clipboard access is blocked. Select the text and copy it manually." | States the problem and a workaround |
| "Write your next book" | Invites the next action without hype |

## 2. Banned phrases

The canonical banned phrase list is
[`tools/eslint-plugin-no-ai-slop/banned-phrases.json`](tools/eslint-plugin-no-ai-slop/banned-phrases.json).
It is the single source for those phrases and their suggested alternatives. Add, remove, or
rewrite entries there, not in this guide. Do not copy the list into other documents.

Enforcement:

- `tools/eslint-plugin-no-ai-slop/index.mjs` loads that JSON file. The rule
  `no-ai-slop/no-ai-slop` reports a match in string literals, template elements, and JSX text in
  `src/**/*.{ts,tsx}`. Tests under `**/*.test.{ts,tsx}` and `tests/**/*.{ts,tsx}` are exempt,
  and the plugin ignores its own folder.
- Matching is case-insensitive substring matching on the text node, so a banned phrase inside
  a longer sentence still fails.
- The same plugin's `no-ai-slop/no-em-dash` rule flags the em dash character in those same
  source positions.
- `node scripts/check-voice.mjs` is the repository voice check. The CI voice job in
  `.github/workflows/ci.yml` runs it. ESLint does not scan Markdown, JSON, CSS, Rust, or YAML,
  so docs and config need the script and human review.
- Vale is an optional local prose linter for editor-time feedback. `.vale.ini` and the
  AuthorCraft style under `.vale/styles/AuthorCraft/` mirror the JSON list and the dash rules.
  It is not a required CI gate and does not replace the plugin or the voice script.

Do not write a banned phrase in a doc, a test fixture outside the exempt test patterns, or a
comment. If you need an example of weak copy, choose a flaw that is not on the list.

## 3. Dashes and punctuation

- Never use the em dash character (U+2014) or the en dash character (U+2013) in product copy,
  docs, comments, or commit messages. This applies repository-wide.
- Replace an em dash with a period, comma, colon, or parentheses. Rewrite the sentence if none
  of those reads naturally.
- Use a hyphen for compounds ("local-first", "bring-your-own-key") and for ranges ("v0.1 to
  v0.2", "120/200/320ms", "4 to 128px"). Do not use a dash as a range separator.
- The ESLint `no-em-dash` rule currently checks U+2014 only in `src` text nodes. It does not
  catch U+2013, Markdown, or comments. The voice script and review cover those gaps.
- Use the serial comma when it prevents ambiguity. Keep exclamation marks out of product copy
  unless a legal notice genuinely requires one (none does today).
- Use straight quotes and apostrophes in code and docs. Do not use curly quotes in UI strings.
- One space after a period. No space before a colon or semicolon.

## 4. Mechanics

| Rule | Guidance |
| --- | --- |
| Person | Second person for the author ("your outline", "you"). First person plural only for the product team in docs when ownership matters. |
| Voice | Active voice. "The editor saves every change" or "Every change saves" beats "Changes are saved by the editor." |
| Tense | Present tense for shipped behavior. Future or "planned" for roadmap items. |
| Sentence case | Headings, buttons, labels, notices, and dialog titles use sentence case: "Export manuscript", "Copy markdown". |
| Contractions | Allowed but optional. v0.1 UI copy avoids them ("cannot", "did not"). Stay consistent within one surface. |
| Numbers | Use numerals for counts, versions, and sizes: "1 word", "12 chapters", "v0.2", "250 wpm". Keep plural logic ("1 word" / "2 words"). |
| Names | Product is "AuthorCraft". Formats are "Markdown", "DOCX", "EPUB", "PDF". Providers are named as the vendor writes them. |
| Jargon | Say "API key", "provider", and "device" when that is the real term. Explain a term on first use in docs. |
| Links | Link text names the destination: "the architecture guide", not "click here". |
| Abbreviations | Define on first use in docs (for example, "bring your own key (BYOK)"). UI copy uses the short form only if the meaning is clear. |

Avoid ableist or violent metaphors, idioms that do not translate, and jokes about the author's
discipline. Do not call a draft "lazy" or an unfinished book "abandoned".

## 5. Product copy rules

### Buttons and controls

- Labels are three words or fewer, start with a verb, and have no trailing period.
- Use the shipped labels: "New book", "Add chapter", "Export", "Download .md", "Copy markdown",
  "Close". Accessible names for icon-only buttons are also short: "Dismiss message", "Close
  export".
- Do not use "OK", "Submit", "Yes", or "Click here" when a specific verb exists.
- A button says what happens next, not how the author should feel.

### Empty states, status, and notices

- Empty states explain the situation in a short title, then one or two sentences with the next
  step. Add at most one action.
- Save state is explicit: "Saving" while queued writes are in flight, "Saved to this device"
  when the queue settles. Do not say "Synced" because nothing leaves the device.
- Outcome notices are short sentences in the past tense: "Manuscript copied to the clipboard."
  "Downloaded {filename}." Failure notices follow the error pattern.
- Do not promise data safety beyond what the code does. Local storage is browser storage under
  `authorcraft.library.v1`; it is not a backup and it is not a cloud service.

### Errors

Every user-facing error follows consequence plus action. See
[`docs/UX_WRITING.md`](docs/UX_WRITING.md) for the full pattern and examples.

1. State what happened or what is now true (the consequence).
2. State what the author can do next (the action).
3. Do not blame the author, do not start with "Oops", and do not show raw stack traces, HTTP
   status codes, or storage keys as the only message.

Shipped example: "This preview cannot save files. Use Copy to move the manuscript into your
editor." Shipped fallback: "Something went wrong. Try again, and reload the app if the problem
continues."

### Planned features

The assistant pane is a placeholder in v0.1. It may say "AI help arrives in v0.2" and describe
what is planned. It must not imply that a model is connected, that a key is stored, or that a
draft is being generated.

| Planned surface | Allowed way to refer to it | Not allowed |
| --- | --- | --- |
| AI assistant (v0.2) | "AI help arrives in v0.2." / "Planned for v0.2: connect your own provider..." | Present-tense claims that AI is available |
| Export formats (v0.3) | "DOCX, EPUB, PDF, and cover export are planned for v0.3." | "Export to EPUB now" |
| Book bible and notes (v0.4) | "Planned for v0.4." | Describing notes as a current feature |
| SQLite storage, signed installers, auto-update (later) | Name the version or say "planned", and keep the storage description accurate for v0.1 | "Your books are stored in SQLite" |
| Deletion, chapter reordering | "Planned" if mentioned at all | UI copy that implies the buttons exist |

## 6. Documentation rules

- Lead with what the reader can do or needs to know. Put prerequisites before commands.
- Use exact commands and paths: `pnpm tokens:build`, `src/styles/tokens.css`,
  `authorcraft.library.v1`. Commands go in fenced code blocks with a language tag where one
  applies.
- Mark every unbuilt feature as planned and tie it to a roadmap version when the version is
  known. Do not write "is" for something that is "planned".
- Separate implemented behavior from design intent. Say "current v0.1 behavior" or "planned"
  when a reader could otherwise confuse the two.
- State limits plainly. Examples: deleting books and chapters has no UI even though the
  repository has a remove method; Markdown is the only export format; no live AI call exists yet.
- Keep headings short and in sentence case. Use tables for comparisons, tokens, states, and
  checklists.
- Update docs in the same change as behavior. Stale docs are defects.

## 7. Before and after rewrites

Weak drafts below avoid the canonical banned list on purpose. Use these patterns to spot
similar problems.

| Weak copy | Revised copy | Rule applied |
| --- | --- | --- |
| "Oops! Something went wrong." | "Something went wrong. Try again, and reload the app if the problem continues." | Name the situation and the next step; no mascot voice |
| "Unable to copy because clipboard permissions were denied." | "Clipboard access is blocked. Select the text and copy it manually." | Consequence plus a workaround the author can use |
| "Your file has been successfully downloaded!" | "Downloaded {filename}." | Short outcome with the actual file name |
| "Click here to save your manuscript as a Markdown file." | "Download .md" with the dialog hint "Markdown file: {filename}" | Two-word action label; the dialog supplies context |
| "Our advanced AI writes your book for you." | "AI help arrives in v0.2. Connect your own provider to draft scenes, revise passages, and build outlines." | Planned feature, honest capability, author stays in control |
| "It saves automatically, so you never have to worry about losing your work." | "Every change saves to this device." | Concrete and verifiable; no fear-based promise |
| "No books were found in your library at this time." | "No books yet. Start your first one." | Short empty state with an invitation |
| "Simply click the plus at the top right to create a chapter." | "No chapters yet. Add the first one." with the "Add chapter" button | Correct location, fewer steps, no "simply" |
| "This feature is coming soon." | "AI help arrives in v0.2." | Names the release instead of vague timing |
| "We are excited to announce a variety of powerful export options!" | "v0.1 exports Markdown. DOCX, EPUB, PDF, and cover export are planned for v0.3." | Separates shipped from planned; no hype |
| "Just run npm install to get started." | "Run `pnpm install --frozen-lockfile`, then `pnpm dev`." | Correct package manager and exact command |
| "The app is super fast and easy to use." | "The editor opens the first book and chapter from local storage and saves each change." | Describes behavior instead of praise |

## 8. Voice review checklist

- No phrase from `tools/eslint-plugin-no-ai-slop/banned-phrases.json`.
- No em dash (U+2014) or en dash (U+2013) characters anywhere.
- No emoji. Icons are Phosphor with `weight="light"`.
- No hype adjectives without a measurable claim.
- Buttons are three words or fewer and start with a verb.
- Errors state the consequence and the next action, without blame.
- Planned features are labeled planned and tied to a version when known.
- Counts and plurals read correctly at 0, 1, and many.
- Docs commands and paths match the repository today.
- Any new banned phrase is added to the JSON file, not copied into a style guide.
