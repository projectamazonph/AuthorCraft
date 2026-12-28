# SOLID Guidelines

How the five SOLID principles apply to AuthorCraft, with the concrete rules reviewers enforce. Related: [ARCHITECTURE.md](ARCHITECTURE.md), [CODE_REVIEW.md](CODE_REVIEW.md), [API_SPECIFICATION.md](API_SPECIFICATION.md).

## The layers in one view

| Layer | Directory | Allowed imports |
| --- | --- | --- |
| Domain | `src/domain` | Domain files only |
| Ports | `src/ports` | `src/domain` types |
| Use cases | `src/usecases` | `src/domain`, `src/ports`, other use-case error module |
| Infrastructure | `src/infra` | `src/domain`, `src/ports` |
| Composition | `src/composition` | Everything above |
| UI | `src/app`, `src/components` | `src/composition`, pure `src/domain` helpers and types |

Forbidden imports:

- `domain`, `ports`, or `usecases` importing from `infra`, `composition`, `app`, `components`, React, Tauri, or `window`.
- `ports` containing classes, functions with behavior, or concrete dependencies.
- `usecases` naming a concrete adapter (`LocalStorageBookRepository`, `OpenAiCompatibleProvider`, `MarkdownBookExporter`) in code.
- UI components calling `localStorage`, `fetch`, or Tauri `invoke` directly.

## Single Responsibility Principle

Each module has one reason to change.

- Domain entities and functions own invariants: title validation, position assignment, timestamp bumps, ordering. `book.ts` does not know how books are stored.
- Each use case class owns one author action. `CreateBook` chooses the default title and saves. `ExportBook` selects an exporter, loads the book, and builds the filename. It does not render Markdown itself.
- Each adapter owns one translation. `LocalStorageBookRepository` maps the library to a JSON array. `MarkdownBookExporter` formats text. `OpenAiCompatibleProvider` maps the port request to HTTP and back.
- `App.tsx` owns workspace presentation and UI state. It does not own persistence rules.

Review signal: a class or file that needs "and" to describe what it does usually has more than one responsibility. In v0.1, `App.tsx` is large because it holds all workspace UI state. If it grows further, extract hooks or panes inside `src/app` without moving business rules out of the domain.

## Open/Closed Principle

Open for extension by adding files in `src/infra` and wiring them in the container; closed for modification of domain and use cases.

Worked example, adding PDF export:

1. Add `src/infra/exporters/pdf-book-exporter.ts` implementing `BookExporter` with `format = 'pdf'`, `extension = 'pdf'`, and a suitable MIME type.
2. Register an instance in the `exporters` array inside `createContainer`.
3. Extend the export contract if binary output is needed. Today `ExportResult.content` is a string, so binary formats require a deliberate API decision recorded in [DECISIONS.md](DECISIONS.md).
4. Add adapter tests and a use case test that requests `pdf`; the error path for missing formats already exists.

`ExportBook` already maps exporters by format and raises `UNSUPPORTED_EXPORT_FORMAT` when none is registered. Adding a format must not require editing the switch logic in `ExportBook` or the domain.

Worked example, adding an AI provider:

1. Implement `AiProvider` in `src/infra/ai/`.
2. Inject it through `ContainerOptions.aiProvider` or extend the container to build it from settings.
3. Keep prompt construction in `SuggestChapterDraft` or a domain service, not in the adapter.

## Liskov Substitution Principle

Every adapter must honor the full port contract so callers can swap it without special cases.

- `BookRepository.list` returns all stored books. `get` returns `null` for a missing id. `save` replaces a book with the same id. `remove` succeeds for a missing id. Both `InMemoryBookRepository` and `LocalStorageBookRepository` satisfy this and return deep copies so callers cannot mutate stored state.
- `BookExporter.render` is synchronous, returns the full file text, and ends Markdown output with a newline. `MarkdownBookExporter` omits empty optional front matter and still emits chapter headings with empty bodies.
- `AiProvider.complete` returns trimmed text with provider metadata. It throws an `Error` with a readable message when the provider rejects the request or returns no text. It never returns an empty completion silently.

When adding an adapter, write the same contract tests you would expect of existing adapters. A SQLite repository, for example, must still let `remove` on a missing id resolve.

## Interface Segregation Principle

Ports are small and purpose-built.

- `BookRepository` exposes four methods. It does not expose storage keys, serialization, or query filters that only one adapter could serve.
- `AiProvider` exposes `id` and `complete`. Streaming in v0.2 should arrive as a separate capability (for example a streaming provider port) or an optional extension, so simple adapters such as a test stub need not implement unused methods.
- `BookExporter` exposes format metadata and `render`. It does not mix download or clipboard concerns, which belong to the UI.

If a consumer needs only part of a port, prefer a new narrow port over adding methods to an existing one.

## Dependency Inversion Principle

High-level policy depends on abstractions it owns.

- `CreateBook`, `AddChapter`, and `SaveChapter` depend on `BookRepository`.
- `ExportBook` depends on a list of `BookExporter` instances passed to its constructor.
- `SuggestChapterDraft` depends on `AiProvider`.
- `src/composition/container.ts` is the only place that names concrete classes and decides which repository the runtime uses.
- UI code receives `AppContainer` (or creates it through `createContainer()`) and calls use cases.

Clock and ID generation are also inverted where tests need determinism: use cases accept `now: () => Date`, domain inputs accept optional `id` and `now`, and `OpenAiCompatibleProvider` accepts `fetchImpl`.

## Rules for adding a feature

1. Put new invariants and pure calculations in `src/domain` first, with tests.
2. If the feature needs an external capability, add or extend a port in `src/ports`.
3. Add one use case class in `src/usecases`. Throw `UseCaseError` for missing resources or missing capabilities; let `DomainError` propagate.
4. Implement any adapter in `src/infra`, keeping it free of React and app state.
5. Wire it in `src/composition/container.ts` and expose it on `AppContainer`.
6. Call the use case from `src/app` or `src/components`. Handle errors by showing `error.message`.
7. Add tests at each layer you touched. See [TDD_PROTOCOL.md](TDD_PROTOCOL.md).

## Common violations to reject

| Smell | Why it breaks the design | Fix |
| --- | --- | --- |
| `import { LocalStorageBookRepository } from '../infra/...'` inside a use case | DIP violation, untestable without storage | Depend on `BookRepository` |
| `window.localStorage` in a component | Bypasses repository and error handling | Call a use case |
| Calling `fetch` inside `SuggestChapterDraft` | Hardcodes transport, untestable | Use `AiProvider` |
| Adding `deleteChapter` logic directly in `App.tsx` | Business rule hidden in UI | Add domain function, use case, container entry, then UI |
| Adding a `format` branch inside `BookExporter.render` | Violates OCP for exporters | Create a new `BookExporter` adapter |
| Exposing `storage` on `AppContainer` | Leaks infrastructure to UI | Keep `books` port and use cases only |
| Throwing plain strings or `Error('Oops')` | Loses code and voice rules | Use `DomainError` or `UseCaseError` with a helpful message |

## Known seams and planned refactors

These are observations, not open defects:

- Error construction for `BOOK_NOT_FOUND` repeats the same message in several use cases. A small shared factory in `src/usecases` would remove duplication without changing contracts. Planned if more use cases appear.
- `App.tsx` combines layout, keyboard handling, save queue, and export actions. Extracting hooks such as a save queue hook is reasonable when v0.2 adds assistant interactions.
- `AppContainer.books` exposes the repository. It is currently used only by tests; keep it out of new UI code.

## Checklist for pull requests

- [ ] Imports follow the layer table.
- [ ] New rules live in the domain, not in components or adapters.
- [ ] New capabilities enter through a port and are wired only in the container.
- [ ] Adapters honor existing contract behavior such as deep copies and missing-id removal.
- [ ] Public exports have TSDoc with descriptions for parameters and return values.
- [ ] `pnpm check` passes, and Rust checks pass when `src-tauri` changes.
- [ ] Any change to these boundaries is recorded as an ADR in [DECISIONS.md](DECISIONS.md).
