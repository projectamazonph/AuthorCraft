# AuthorCraft Docstring Standard

Status: current for v0.1.0. Last updated: December 2026. Applies to TypeScript in `src/` and
public Rust items in `src-tauri/`.

Docstrings explain intent and contracts. Types already show shapes, so comments should say what
a function does, what each input means, and what comes back. Write the docstring in the same
edit as the code it describes.

## 1. Public surface

The configured ESLint JSDoc rule applies to `src/**/*.{ts,tsx}`, excluding
`src/**/*.test.{ts,tsx}` and `src/vite-env.d.ts`. It requires comments on public declarations
for these node types:

- function declarations
- class declarations
- class method definitions
- arrow functions
- function expressions

In practice, document every exported item a caller can use:

| Layer | Examples of documented exports |
| --- | --- |
| Domain | `Book`, `Chapter`, `ChapterStatus`, domain errors, `countWords` |
| Ports | `BookRepository`, `AiProvider`, `BookExporter` |
| Use cases | `CreateBook`, `ListBooks`, `UpdateBookDetails`, `AddChapter`, `SaveChapter`, `ExportBook`, `SuggestChapterDraft` |
| Infrastructure | `InMemoryBookRepository`, `LocalStorageBookRepository`, `OpenAiCompatibleProvider`, `MarkdownBookExporter` |
| Composition | `createContainer` and its options |
| UI | `App`, `AppProps`, `Button`, `ButtonProps`, `ButtonVariant`, `EmptyState`, `EmptyStateProps` |

Add a summary to every exported interface and type alias, and document fields whose meaning is
not obvious from the name. Property-level comments are convention, not a separately configured
lint rule. Non-exported helpers may omit docstrings when the name and code are self-evident.
Document them when logic is subtle, as `src/app/App.tsx` does for `describeError`, `applyBook`,
and the queue and export handlers.

Rust items follow the convention in section 5. Tests, CSS, configuration files, and Markdown
are outside the JSDoc rule.

## 2. Enforcement

`eslint.config.mjs` enables `eslint-plugin-jsdoc` with `settings.jsdoc.mode: "typescript"` for
`src/**/*.{ts,tsx}`, excluding tests and `src/vite-env.d.ts`.

| Rule | Setting | Effect |
| --- | --- | --- |
| `jsdoc/require-jsdoc` | `error`, `publicOnly: true`, with functions, classes, methods, arrows, and function expressions required | Public callables and classes need a doc block |
| `jsdoc/require-param` | `error` | Every documented parameter in the signature must have a `@param` tag |
| `jsdoc/require-param-description` | `error` | A `@param` tag without description text fails |
| `jsdoc/require-returns` | `error` | Functions that return a value need a `@returns` tag |
| `jsdoc/require-returns-description` | `error` | A `@returns` tag without description text fails |

Run `pnpm lint` or `pnpm check` to verify. `@throws`, `@example`, `@deprecated`, and `@see` are
not required by the current configuration. Use them when they add real information. The local
`no-ai-slop` rules run on string literals, template elements, and JSX text in `src/`, not on
comments, but docstrings should still follow the plain style in `VOICE_GUIDE.md`.

## 3. TSDoc rules

1. Use one `/** ... */` block immediately above the declaration. Every line starts with `*`
   aligned under the first `*`. Do not use `//` or `/* */` for API docs.
2. Open with a summary sentence in the present tense. Say what the item does or represents and
   why it exists. End with a period. For a component, say what it renders.
3. Add one blank `*` line between the summary (or body text) and the first tag.
4. Write `@param name - Description.` with the hyphen and a sentence. The description states
   meaning, units, constraints, or what happens when the value is omitted.
5. For a React component that takes a props object, document the object first and then each
   property the component handles:
   `@param props - Button attributes, optional icon, and visual variant.` followed by
   `@param props.variant - Visual weight: primary, secondary, or ghost.`
   Skip documenting `...rest`; it is forwarded native attributes.
6. Write `@returns Description.` for every function, method, or hook that returns a value,
   including async functions. Describe the returned value or effect, not its TypeScript type.
   Pure `void` functions describe their effect in the summary and omit `@returns`.
7. Do not put `{types}`, `@description`, `@typedef`, `@property`, or `@memberof` in
   TypeScript docstrings. TypeScript already supplies the types and `jsdoc.mode` is
   `typescript`. Use plain names in backticks when a description references code.
8. Do not use Markdown headings inside a short docstring. Keep it to a summary, optional
   context sentence, and tags. Use `@throws` for a condition callers must handle:
   `@throws A domain error when the chapter no longer exists in the book.` The thrown error
   carries a code and a user-facing message; keep that message in the consequence plus action
   pattern from `docs/UX_WRITING.md`.
9. Use `@deprecated` with the replacement, and `@see` for a related use case or guide. Code in
   `@example` blocks must compile in principle and must not contain real keys or personal data.
10. Do not repeat parameter names as descriptions, write "See code", or pad with filler. If a
    behavior is surprising, state it in the summary.

Hyphens inside docstrings are fine. Do not use em dash (U+2014) or en dash (U+2013)
characters; use a colon, comma, parentheses, or a new sentence.

## 4. TypeScript examples

Good, from `src/components/Button.tsx`:

```ts
/**
 * Shared button. Primary actions use ink text on the accent color so contrast
 * stays above WCAG AA. Labels should be three words or fewer.
 *
 * @param props - Button attributes, optional icon, and visual variant.
 * @param props.variant - Visual weight: primary, secondary, or ghost.
 * @param props.icon - Phosphor icon rendered before the label.
 * @param props.children - Button label content.
 * @param props.className - Extra classes merged onto the button.
 * @param props.type - Native button type; defaults to "button".
 * @returns An accessible button element.
 */
export function Button({ ... }: ButtonProps): JSX.Element {
  // ...
}
```

Good summary for a pure helper with no return value, from `src/app/App.tsx`:

```ts
/**
 * Inserts or replaces a saved book and keeps the library ordered by activity.
 *
 * @param updated - Book returned by a use case.
 */
function applyBook(updated: Book): void {
  // ...
}
```

Good async contract:

```ts
/**
 * Loads all books ordered for the library and selects the first book and chapter.
 *
 * @returns A promise that resolves when the initial library state is ready.
 * @throws A storage error when reading the local repository fails.
 */
```

Weak docstring and why it fails review:

```ts
/**
 * Saves.
 * @param {string} bookId
 * @param id
 */
export async function saveBook(bookId: string, chapterId: string) {
  // ...
}
```

Problems: the summary is vague, `{string}` is a redundant type annotation, the first
description is missing, `id` does not match the signature, and there is no `@returns` for the
resolved book. A corrected version:

```ts
/**
 * Saves the latest title and prose for one chapter and returns the updated book.
 *
 * @param bookId - Identifier of the book that owns the chapter.
 * @param chapterId - Identifier of the chapter being edited.
 * @param patch - New title, content, or both to apply.
 * @returns The updated book with the saved chapter and refreshed timestamp.
 * @throws A use case error when the book or chapter no longer exists.
 */
export async function saveBook(
  bookId: string,
  chapterId: string,
  patch: { title?: string; content?: string },
): Promise<Book> {
  // ...
}
```

Review checklist for TypeScript:

- Exported declaration has a `/** */` block directly above it.
- Summary is specific, present tense, and ends with a period.
- Every parameter in the signature has a matching `@param` with a description.
- Non-void returns have a `@returns` with a description.
- No `{type}` annotations and no filler.
- React component properties use the `props.name` form.
- Error behavior is documented when callers must handle it.

## 5. Rust doc comment convention

Rust code in `src-tauri/` uses rustdoc comments. No Rust doc lint is configured in the current
quality commands, so this convention is checked in review alongside `cargo fmt --check`,
`cargo clippy -- -D warnings`, and `cargo test` in `src-tauri/`.

- Use `//!` inner doc comments at the top of `lib.rs` or a module to state the module purpose.
- Use `///` outer doc comments immediately above every public item: structs, enums, fields
  that need explanation, constants, functions, traits, and Tauri commands. Do not use `#[doc]`
  unless a macro requires it.
- Start with a third-person present summary ("Returns", "Builds", "Registers") and end with a
  period. Add body paragraphs only when behavior needs detail.
- Use rustdoc section headings only when they have content: `# Arguments`, `# Returns`,
  `# Errors`, `# Panics`, `# Safety`, and `# Examples`. Include `# Errors` whenever the item
  returns `Result`, and `# Safety` for every `unsafe fn`.
- For a Tauri command, document its user-visible purpose, argument meanings, return payload,
  and error path. Command names are part of the frontend contract, so note breaking changes in
  the same pull request that changes the TypeScript call site.
- Examples must use `no_run` or `ignore` when they cannot compile as doctests inside a binary
  crate, and must never include real credentials.
- Keep comments free of em dash (U+2014) and en dash (U+2013) characters, matching the copy
  rules for the rest of the repository.

Illustrative shape (this shows formatting, not the current `app_info` signature):

```rust
//! Tauri commands and plugin registration for AuthorCraft.

/// Application identity returned to the frontend for the About surface.
#[derive(serde::Serialize)]
pub struct AppInfo {
    /// Product name shown in the interface.
    pub name: String,
    /// Semantic version from the Tauri package metadata.
    pub version: String,
}

/// Returns the application name and version to the frontend.
///
/// # Errors
///
/// Returns an error when the version metadata cannot be loaded from the app handle.
#[tauri::command]
pub fn app_info(app: tauri::AppHandle) -> Result<AppInfo, String> {
    // Implementation reads package info and maps errors to a short message.
}
```

Review checklist for Rust:

- Module and public items carry `//!` or `///` docs.
- Summary is present tense and specific.
- `Result` items state their error conditions under `# Errors`.
- `unsafe` items state their invariants under `# Safety`.
- Examples compile or are marked `no_run` or `ignore`, with no secrets.

## 6. Maintenance

When a signature, return value, side effect, or error condition changes, update the docstring
in the same commit. If a docstring and the implementation disagree, the docstring is wrong until
proven otherwise. Delete comments that only restate syntax. The goal is a caller who can use
the function correctly without reading its body.
