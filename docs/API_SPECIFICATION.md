# API Specification

Internal contracts for AuthorCraft v0.1.0, plus the built Tauri command and the planned provider and command surfaces. Everything marked Planned or Proposed is not implemented. Source files are the authority when this document and code disagree. Related: [ARCHITECTURE.md](ARCHITECTURE.md), [DATA_FLOW.md](DATA_FLOW.md), [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md).

## Conventions

- IDs are opaque strings (`BookId`, `ChapterId`). Domain functions generate UUIDs via `crypto.randomUUID()` with a timestamp and random suffix fallback.
- Timestamps (`createdAt`, `updatedAt`, chapter `updatedAt`) are ISO 8601 strings produced by `Date.prototype.toISOString()`.
- Repository and use case methods are asynchronous unless noted. `BookExporter.render` is synchronous.
- Errors carry a `code` and a human-readable `message` intended for display. Do not parse messages; branch on codes.
- Optional fields left `undefined` in a patch keep the existing value. Blank strings in patches are normalized as described per function.

## Domain types

```ts
type BookId = string;
type ChapterId = string;
type ChapterStatus = 'draft' | 'revising' | 'done';

interface Chapter {
  readonly id: ChapterId;
  readonly bookId: BookId;
  title: string;
  content: string;
  summary: string;
  position: number;
  status: ChapterStatus;
  updatedAt: string;
}

interface Book {
  readonly id: BookId;
  title: string;
  subtitle: string;
  author: string;
  description: string;
  chapters: Chapter[];
  readonly createdAt: string;
  updatedAt: string;
}
```

Constants: `DEFAULT_BOOK_TITLE = 'Untitled book'`, `DEFAULT_CHAPTER_TITLE = 'Untitled chapter'`.

## Domain functions (`src/domain/entities/book.ts`)

| Function | Signature | Behavior | Errors |
| --- | --- | --- | --- |
| `createBook` | `(input: CreateBookInput) => Book` | Trims title and optional metadata; sets `createdAt` and `updatedAt` from `input.now` or current time; starts with `chapters: []` | `DomainError` `BOOK_TITLE_REQUIRED` when title is blank |
| `updateBookDetails` | `(book: Book, patch: BookDetailsPatch, now?: Date) => Book` | Returns a new book; omitted fields unchanged; trims supplied subtitle, author, description; bumps `updatedAt` | `DomainError` `BOOK_TITLE_REQUIRED` when patched title is blank |
| `addChapterToBook` | `(book: Book, input: CreateChapterInput) => { book: Book; chapter: Chapter }` | Appends chapter; `position` is `max(existing positions) + 1`, or `0` for the first chapter; new chapters start with empty content and summary and status `draft`; bumps book `updatedAt` | `DomainError` `CHAPTER_TITLE_REQUIRED` when title is blank |
| `updateChapter` | `(book: Book, chapterId: ChapterId, patch: { title?: string; content?: string; summary?: string; status?: ChapterStatus }, now?: Date) => Book` | Returns a new book with the matched chapter replaced; trims title and summary; content and status stored as given; bumps chapter and book `updatedAt` | `DomainError` `CHAPTER_NOT_FOUND`, `DomainError` `CHAPTER_TITLE_REQUIRED` |
| `orderedChapters` | `(book: Book) => Chapter[]` | New array sorted by ascending `position`, ties broken by `title.localeCompare` | None |

Input types:

- `CreateBookInput`: `title` (required), optional `author`, `subtitle`, `description`, `id`, `now`.
- `CreateChapterInput`: `title` (required), optional `id`, `now`.
- `BookDetailsPatch`: optional `title`, `subtitle`, `author`, `description`.

## Word count service (`src/domain/services/word-count.ts`)

| Function | Signature | Behavior |
| --- | --- | --- |
| `countWords` | `(text: string) => number` | Splits on whitespace after trim; ignores tokens with no Unicode letter or digit; empty or whitespace-only input returns 0 |
| `countBookWords` | `(book: Book) => number` | Sum of `countWords(chapter.content)` over all chapters |
| `estimateReadingMinutes` | `(words: number) => number` | `0` when `words <= 0`, otherwise `Math.ceil(words / 250)` |

## Ports (`src/ports`)

### `BookRepository` (`book-repository.ts`)

| Member | Signature | Contract |
| --- | --- | --- |
| `list` | `() => Promise<Book[]>` | All stored books, newest activity first is the convention; callers such as `ListBooks` sort explicitly |
| `get` | `(id: BookId) => Promise<Book \| null>` | Returns the book or `null`; returned objects are deep copies |
| `save` | `(book: Book) => Promise<void>` | Inserts or replaces by `book.id`; resolves after persistence |
| `remove` | `(id: BookId) => Promise<void>` | Deletes by id; deleting a missing id resolves |

### `AiProvider` (`ai-provider.ts`)

| Type or member | Signature | Notes |
| --- | --- | --- |
| `AiRole` | `'system' \| 'user' \| 'assistant'` | Message role |
| `AiMessage` | `{ readonly role: AiRole; readonly content: string }` | One chat message |
| `AiCompletionRequest` | `{ readonly messages: readonly AiMessage[]; readonly model?: string; readonly temperature?: number; readonly maxTokens?: number }` | Provider-agnostic completion input |
| `AiCompletion` | `{ readonly text: string; readonly model: string; readonly provider: string }` | Normalized output; `text` is trimmed |
| `AiProvider.id` | `readonly id: string` | For example `openai-compatible` or `ollama` |
| `AiProvider.complete` | `(request: AiCompletionRequest) => Promise<AiCompletion>` | Rejects with `Error` carrying an author-readable message on transport or empty response failure |

### `BookExporter` (`book-exporter.ts`)

| Type or member | Signature | Notes |
| --- | --- | --- |
| `ExportFormat` | `'markdown' \| 'docx' \| 'epub' \| 'pdf'` | Registered exporters are looked up by this value |
| `BookExporter.format` | `readonly format: ExportFormat` | Format produced |
| `BookExporter.extension` | `readonly extension: string` | Without dot, for example `md` |
| `BookExporter.mimeType` | `readonly mimeType: string` | Used for clipboard and Blob download |
| `BookExporter.render` | `(book: Book) => string` | Synchronous full-file text; v0.1 contract only supports text output |

## Use case contracts (`src/usecases`)

Every use case is constructed with its dependencies (repository, optional `now: () => Date` clock, exporters, or provider) and exposes `execute`.

| Use case | Request | Response | Errors |
| --- | --- | --- | --- |
| `ListBooks` | none | `Promise<Book[]>` sorted by `updatedAt` descending | Repository errors only |
| `CreateBook` | `{ title?: string; subtitle?: string; author?: string; description?: string }` (defaults to `{}`) | `Promise<Book>` saved | `DomainError` `BOOK_TITLE_REQUIRED` is unreachable through `execute` because blank titles become `Untitled book`; repository errors propagate |
| `UpdateBookDetails` | `{ bookId: string; title?: string; subtitle?: string; author?: string; description?: string }` | `Promise<Book>` updated and saved | `UseCaseError` `BOOK_NOT_FOUND`; `DomainError` `BOOK_TITLE_REQUIRED` |
| `AddChapter` | `{ bookId: string; title?: string }` | `Promise<{ book: Book; chapter: Chapter }>` | `UseCaseError` `BOOK_NOT_FOUND`; `DomainError` `CHAPTER_TITLE_REQUIRED` is unreachable through `execute` because blank titles become `Untitled chapter` |
| `SaveChapter` | `{ bookId: string; chapterId: string; title?: string; content?: string; summary?: string; status?: ChapterStatus }` | `Promise<Book>` updated and saved | `UseCaseError` `BOOK_NOT_FOUND`; `DomainError` `CHAPTER_NOT_FOUND` or `CHAPTER_TITLE_REQUIRED` |
| `ExportBook` | `{ bookId: string; format: ExportFormat }` | `Promise<{ filename: string; mimeType: string; content: string }>` | `UseCaseError` `UNSUPPORTED_EXPORT_FORMAT` (checked before loading the book), `UseCaseError` `BOOK_NOT_FOUND` |
| `SuggestChapterDraft` | `{ bookId: string; chapterId: string; instruction?: string }` | `Promise<{ draft: string; providerId: string; model: string }>` | `UseCaseError` `BOOK_NOT_FOUND`, `UseCaseError` `CHAPTER_NOT_FOUND`; provider `Error` passes through; draft is never saved |

Additional exported helpers:

- `slugify(title: string): string` in `export-book.ts`. NFKD normalize, strip combining marks, lowercase, replace non `[a-z0-9]` runs with `-`, trim hyphens, fall back to `untitled-book`.
- `buildChapterPrompt(book: Book, chapter: Chapter, instruction?: string): AiMessage[]` in `suggest-chapter-draft.ts`. Returns a system message and one user message. The user message contains book title, optional subtitle, author, description, a numbered outline of `orderedChapters` (title plus summary when present), current chapter title, existing chapter text (trimmed; if longer than 6000 characters only the final 6000 characters are kept; `(none yet)` when empty), and an optional trimmed `Author instruction:` line. Sections are joined by blank lines. The system message asks for a developmental editor that matches voice and tense, continues naturally, and returns only new prose with no headings, commentary, or quotation marks.

## Error catalogue

`DomainError` (`src/domain/errors.ts`) and `UseCaseError` (`src/usecases/errors.ts`) both extend `Error` with `name` set to the class name and a readonly `code`.

| Class | Code | Message | Raised by |
| --- | --- | --- | --- |
| `DomainError` | `BOOK_TITLE_REQUIRED` | A book needs a title before it can be saved. | `createBook`, `updateBookDetails` |
| `DomainError` | `CHAPTER_TITLE_REQUIRED` | A chapter needs a title before it can be added to the outline. / A chapter needs a title before it can be saved. | `addChapterToBook`, `updateChapter` |
| `DomainError` | `CHAPTER_NOT_FOUND` | That chapter is no longer in the outline. Refresh the book and try again. | `updateChapter` via `SaveChapter` |
| `UseCaseError` | `BOOK_NOT_FOUND` | That book is no longer in your library. Pick another book or create a new one. | `UpdateBookDetails`, `AddChapter`, `SaveChapter`, `ExportBook`, `SuggestChapterDraft` |
| `UseCaseError` | `CHAPTER_NOT_FOUND` | That chapter is no longer in the outline. Pick another chapter and try again. | `SuggestChapterDraft` |
| `UseCaseError` | `UNSUPPORTED_EXPORT_FORMAT` | AuthorCraft cannot export `<FORMAT>` files yet. Choose Markdown for now. | `ExportBook` |
| `Error` | none | The AI provider rejected the request (HTTP `<status>`). Check the provider settings and try again. | `OpenAiCompatibleProvider` |
| `Error` | none | The AI provider returned an empty response. Try again or switch to another model. | `OpenAiCompatibleProvider` |

## Composition API (`src/composition/container.ts`)

| Export | Signature | Behavior |
| --- | --- | --- |
| `ContainerOptions` | `{ books?: BookRepository; storage?: StorageLike \| null; now?: () => Date; aiProvider?: AiProvider }` | Overrides for tests and host shells |
| `AppContainer` | `{ books; listBooks; createBook; updateBookDetails; addChapter; saveChapter; exportBook; suggestChapterDraft? }` | Ready-to-use services for the UI |
| `resolveBookRepository` | `(storage?: StorageLike \| null) => BookRepository` | Explicit storage object gives `LocalStorageBookRepository`; `null` gives memory; `undefined` tries `window.localStorage` and falls back to memory on absence or exception |
| `createContainer` | `(options?: ContainerOptions) => AppContainer` | Registers only `MarkdownBookExporter`; attaches `SuggestChapterDraft` only when `options.aiProvider` is provided |

`StorageLike`: `{ getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }`.

## Tauri command surface

### Built

| Command | Arguments | Returns | Location |
| --- | --- | --- | --- |
| `app_info` | none | `AppInfo { name: string; version: string }` (serialized as `name`, `version`) | `src-tauri/src/lib.rs` |

`name` is always `AuthorCraft`. `version` is the crate version from `Cargo.toml` (`0.1.0` at bootstrap). The frontend can call it with `invoke('app_info')` from `@tauri-apps/api/core`, though no v0.1 UI calls it yet.

### Planned (Proposed, not built)

These command names are proposals for future milestones. They are not registered in `lib.rs` and must not be called from the frontend. Final names and payloads require an ADR and security review.

| Proposed command | Milestone | Purpose |
| --- | --- | --- |
| `keychain_set_key` / `keychain_has_key` / `keychain_delete_key` | v0.2 | Store, check, and delete provider API keys in the OS keychain without returning stored secrets to the webview |
| `ai_complete` / streaming equivalent | v0.2 (if proxying through Rust) | Optional Rust-side provider proxy if the webview cannot satisfy CSP or CORS requirements |
| `export_save_file` | v0.3 | Show a native save dialog and write exported bytes to disk |
| `library_*` storage commands or SQLite plugin | v1.0 | Back `BookRepository` with SQLite and the migration from `authorcraft.library.v1` |

## Provider HTTP surfaces

### Built adapter: OpenAI-compatible chat completions

Implemented in `src/infra/ai/openai-compatible-provider.ts`. Present in code, not called by the v0.1 UI.

Configuration (`OpenAiCompatibleConfig`): `baseUrl` (required, trailing slashes removed), `model` (required), optional `apiKey`, optional `providerId` (default `openai-compatible`), optional `fetchImpl` (default `fetch`).

Request:

```http
POST {baseUrl}/chat/completions
Content-Type: application/json
Authorization: Bearer <apiKey>   (only when apiKey is set)

{
  "model": "<request.model or configured model>",
  "messages": [{ "role": "system | user | assistant", "content": "..." }],
  "temperature": 0.7,             (only when request.temperature is defined)
  "max_tokens": 800               (only when request.maxTokens is defined)
}
```

Response handling: reads `choices[0].message.content` and trims it; returned `model` is the response `model`, falling back to the request model, then the configured model; `provider` is the provider id. Non-2xx responses throw the HTTP error message shown in the error catalogue. Missing or blank content throws the empty-response error. JSON parse errors and network failures propagate from `fetch` or `response.json()`.

Current limitations: no timeout or abort signal, no retry, no streaming, no token usage parsing, no proxy support. These are Planned for v0.2.

Known base URL examples for configuration only: OpenAI `https://api.openai.com/v1`, OpenRouter `https://openrouter.ai/api/v1`, local Ollama `http://localhost:11434/v1`.

### Planned provider adapters (v0.2, Proposed)

| Provider | Planned HTTP surface | Translation notes |
| --- | --- | --- |
| OpenAI, OpenRouter, Ollama/local | OpenAI-compatible `/chat/completions` | Reuse `OpenAiCompatibleProvider` with different `baseUrl`, `model`, and optional `apiKey` |
| Anthropic | Messages API `POST https://api.anthropic.com/v1/messages` | Map system messages to the top-level `system` field, send `x-api-key` and `anthropic-version` headers, map `max_tokens`, normalize `content[0].text`; key from OS keychain |
| Google | Gemini API generate content endpoint | Map system instruction, contents, and generation settings; normalize candidate text; key from OS keychain |

Streaming is Planned as a separate capability rather than a change to `AiProvider.complete`, so simple adapters remain valid. Verify exact provider request and response fields against current provider documentation during implementation.

## Compatibility rules

- Port changes are breaking changes. Add a new port or an optional capability and record the decision in [DECISIONS.md](DECISIONS.md).
- Use case request types may gain optional fields without a major version bump. Required fields or result shape changes require updating the UI, tests, and this document in the same change.
- `ExportResult.content` is text. Binary export formats need a new contract, for example `Uint8Array` content or a separate save path.
- Error codes are stable identifiers. Renaming a code requires a search across source and tests.

## Related documents

- [DATA_FLOW.md](DATA_FLOW.md) for how these contracts are used at runtime.
- [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) for persistence formats.
- [SECURITY.md](SECURITY.md) for how the planned provider and keychain surfaces must be protected.
