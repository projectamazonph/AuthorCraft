# Architecture

Status: v0.1.0, December 2026. This document describes the code that exists today and labels roadmap items as Planned. Related docs: [Decisions](DECISIONS.md), [Data flow](DATA_FLOW.md), [SOLID guidelines](SOLID_GUIDELINES.md), [API specification](API_SPECIFICATION.md), [Database schema](DATABASE_SCHEMA.md).

## Overview

AuthorCraft is a local-first desktop ebook authoring app. The repository is a single Tauri 2 project with a React 19 and TypeScript frontend in `src/` and a small Rust shell in `src-tauri/`. The frontend is organized into five SOLID layers with dependencies pointing inward: domain, ports, use cases, infrastructure, and composition. UI code sits outside those layers in `src/app` and `src/components` and talks only to the container.

The shipped v0.1 workspace lets an author create and select books, rename a book title inline, add chapters to an outline, write chapter prose with autosave to `localStorage`, see word counts, and export Markdown. AI code exists behind a port but is not wired to the UI. See [DATA_FLOW.md](DATA_FLOW.md) for the step-by-step flows.

## Design principles

1. Local-first: the manuscript lives on the author's device. v0.1 makes no network calls.
2. Dependency inversion: domain and use cases define the contracts they need; adapters satisfy them.
3. Pure core: `src/domain` has no React, browser storage, network, or Tauri imports.
4. One composition root: `src/composition/container.ts` is the only module that names concrete adapters.
5. Explicit failure: errors carry stable codes and sentences an author can act on.
6. Design tokens are data: CSS variables come from `tokens/authorcraft.tokens.json`, never from hand-edited hex values in component CSS.

## Layer map

| Layer | Directory | Responsibility | May import |
| --- | --- | --- | --- |
| Domain | `src/domain` | Entities, invariants, domain errors, pure services such as word count | Nothing from other layers |
| Ports | `src/ports` | Interfaces for persistence, AI completion, and export | `src/domain` types only |
| Use cases | `src/usecases` | One class per author action, orchestration, use-case errors | `src/domain`, `src/ports` |
| Infrastructure | `src/infra` | Adapters that implement ports (repositories, AI provider, exporters) | `src/domain`, `src/ports` |
| Composition | `src/composition` | Wires adapters into use cases, selects the active repository | All of the above |
| Presentation | `src/app`, `src/components`, `src/styles` | React workspace, primitives, global CSS and generated tokens | `src/composition`, `src/domain` read-only types and services |
| Desktop shell | `src-tauri` | Tauri bootstrap, commands, plugins, window and CSP configuration | Tauri crates and Rust standard library |

```text
src/app, src/components  (UI)
          |
          v
src/composition/container.ts  (wiring only)
          |
          v
src/usecases  --->  src/ports  <---  src/infra
          |               |
          +------>  src/domain
```

Arrows show the direction of source imports. `src/infra` implementations point at ports, never the reverse. `src/app/App.tsx` imports `orderedChapters` and `countWords` from the domain for display math, which is a read-only use of pure functions.

## Domain layer

`src/domain/entities/book.ts` defines `Book`, `Chapter`, `ChapterStatus` (`draft`, `revising`, `done`), and the defaults `Untitled book` and `Untitled chapter`. State changes are pure functions that return new objects:

- `createBook` trims and validates the title, normalizes optional metadata, sets timestamps, and starts with no chapters.
- `updateBookDetails` patches title, subtitle, author, or description and bumps `updatedAt`.
- `addChapterToBook` appends a chapter with `position` equal to the highest existing position plus one, or zero for the first chapter.
- `updateChapter` patches title, content, summary, or status for one chapter and bumps both chapter and book timestamps.
- `orderedChapters` returns a sorted copy by position, then title as a tie-breaker.

IDs come from `crypto.randomUUID()` when available, with a timestamp and random suffix fallback. `src/domain/errors.ts` defines `DomainError` with a `code` property and a user-facing message. `src/domain/services/word-count.ts` implements `countWords`, `countBookWords`, and `estimateReadingMinutes` at 250 words per minute.

Domain error codes in use: `BOOK_TITLE_REQUIRED`, `CHAPTER_TITLE_REQUIRED`, `CHAPTER_NOT_FOUND`.

## Ports

- `src/ports/book-repository.ts`: `BookRepository` with `list()`, `get(id)`, `save(book)`, and `remove(id)`. All methods are asynchronous. `remove` on a missing id succeeds.
- `src/ports/ai-provider.ts`: `AiProvider` with an `id` and `complete(request)` returning normalized `AiCompletion` metadata. The request carries chat messages plus optional model, temperature, and max tokens.
- `src/ports/book-exporter.ts`: `BookExporter` with `format`, `extension`, `mimeType`, and a synchronous `render(book)` method. `ExportFormat` is `markdown | docx | epub | pdf`; only `markdown` has an adapter.

Full signatures and semantics are in [API_SPECIFICATION.md](API_SPECIFICATION.md).

## Use cases

Each use case is a class in `src/usecases/` constructed with its port dependencies and a clock function:

| Class | File | Purpose |
| --- | --- | --- |
| `ListBooks` | `list-books.ts` | Loads books and sorts by `updatedAt` descending |
| `CreateBook` | `create-book.ts` | Creates a book, falling back to `Untitled book` for blank input |
| `UpdateBookDetails` | `update-book-details.ts` | Loads a book, applies metadata patch, saves it |
| `AddChapter` | `add-chapter.ts` | Loads a book, appends a chapter, saves the book |
| `SaveChapter` | `save-chapter.ts` | Loads a book, applies a chapter patch, saves the book |
| `ExportBook` | `export-book.ts` | Selects an exporter by format, renders the book, builds a slugified filename |
| `SuggestChapterDraft` | `suggest-chapter-draft.ts` | Builds a prompt from book context and calls an `AiProvider` |

Missing books raise `UseCaseError` with code `BOOK_NOT_FOUND`. Unsupported export formats raise `UNSUPPORTED_EXPORT_FORMAT`. `SuggestChapterDraft` raises `CHAPTER_NOT_FOUND`. Domain validation errors pass through unchanged.

## Infrastructure adapters

| Adapter | File | Notes |
| --- | --- | --- |
| `InMemoryBookRepository` | `src/infra/repositories/in-memory-book-repository.ts` | Map-backed, returns deep copies, used in tests and as a storage fallback |
| `LocalStorageBookRepository` | `src/infra/repositories/local-storage-book-repository.ts` | Serializes the whole library as a JSON array under `authorcraft.library.v1` |
| `MarkdownBookExporter` | `src/infra/exporters/markdown-book-exporter.ts` | Title block, optional subtitle, author, description, divider, then `##` chapter headings |
| `OpenAiCompatibleProvider` | `src/infra/ai/openai-compatible-provider.ts` | POSTs to `/chat/completions` on a configurable base URL; optional bearer token |

`LocalStorageBookRepository` validates that each stored item has string `id`, `title`, `updatedAt` and an array `chapters`. Unreadable or non-array JSON yields an empty list rather than an exception. Storage details are in [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md).

## Composition root

`src/composition/container.ts` exports:

- `resolveBookRepository(storage?)`: returns `LocalStorageBookRepository` when storage is supplied or `window.localStorage` is reachable, otherwise falls back to `InMemoryBookRepository`. A caught exception while accessing `window.localStorage` also falls back to memory.
- `createContainer(options)`: builds `AppContainer` with `listBooks`, `createBook`, `updateBookDetails`, `addChapter`, `saveChapter`, and `exportBook`. `suggestChapterDraft` is attached only when an `aiProvider` option is passed.

`ContainerOptions` accepts `books`, `storage`, `now`, and `aiProvider` overrides. Tests inject an in-memory repository, a fake clock, or a stub provider. `AppContainer.books` is exposed for tests and future tooling, not used by UI components.

## Presentation layer

`src/app/App.tsx` is the workspace shell. It creates or receives a container, loads books on mount, and selects the most recently updated book and its first ordered chapter. The layout has a top bar with inline book title editing and an Export button, a left sidebar for the library and outline, a center chapter editor, a right assistant placeholder, a status bar for word counts and save state, and an export dialog.

State lives in `App` as React hooks: books, active book id, active chapter id, draft title and content, save indicator, status notice, and the current export result. A promise chain held in a ref (`saveQueue`) serializes chapter saves so rapid edits persist in order.

`src/components/Button.tsx` and `src/components/EmptyState.tsx` are shared primitives. Icons come from `@phosphor-icons/react` with `weight="light"`. Fonts are self-hosted through `@fontsource/space-grotesk` and `@fontsource/jetbrains-mono`. `src/styles/tokens.css` is generated from `tokens/authorcraft.tokens.json` by `scripts/build-tokens.mjs`; `src/styles/global.css` and `src/app/App.css` consume the variables.

## Desktop shell

`src-tauri/src/lib.rs` defines the `AppInfo` struct (product name and version), the `app_info` Tauri command, and `run()`, which registers `tauri_plugin_opener` and the `app_info` handler. `src-tauri/src/main.rs` calls `authorcraft_lib::run()` and suppresses the console window in release builds.

`src-tauri/tauri.conf.json` sets product name `AuthorCraft`, version `0.1.0`, identifier `com.authorcraft.app`, a 1280x800 window with a 960x640 minimum, a strict content security policy, and bundle metadata. `src-tauri/capabilities/default.json` grants `core:default` and `opener:default` to the main window. `Cargo.toml` uses edition 2024 and a size-optimized release profile.

## What is built versus planned

Built in v0.1.0:

- Library, outline, chapter editor with autosave, inline book rename, word counts, and Markdown export.
- `localStorage` persistence behind `BookRepository`, with an in-memory fallback.
- Rust `app_info` command and opener plugin registration.
- Token pipeline and quality tooling.

Present in code but not wired to the UI:

- `AiProvider`, `OpenAiCompatibleProvider`, and `SuggestChapterDraft` with `buildChapterPrompt`. No settings screen, no key storage, no assistant actions.

Planned, not built:

- v0.2: live AI assistant, streaming, providers (OpenAI, Anthropic, Google, OpenRouter, Ollama/local), OS keychain key storage, book-context prompts in the UI.
- v0.3: DOCX, EPUB, PDF, and cover export adapters.
- v0.4: book bible, notes, and continuity context.
- v1.0: SQLite repository, signed installers, auto-update, accessibility audit, UI for deleting books and chapters, chapter reordering.

## Related documents

- [DATA_FLOW.md](DATA_FLOW.md) for runtime sequences.
- [INTEGRATION_MAP.md](INTEGRATION_MAP.md) for external systems and boundaries.
- [DECISIONS.md](DECISIONS.md) for the rationale behind these choices.
- [BUILD_SPEC.md](BUILD_SPEC.md) for toolchain and build commands.
