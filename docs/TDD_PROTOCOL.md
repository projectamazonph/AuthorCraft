# TDD Protocol

How AuthorCraft changes are specified with tests before or alongside production code. The protocol applies to every behavior change in `src/` and `src-tauri/`. Related: [TESTING.md](TESTING.md), [CODE_REVIEW.md](CODE_REVIEW.md), [ARCHITECTURE.md](ARCHITECTURE.md).

## Core rules

1. Write or update a failing test first for every new behavior, bug fix, or refactor that changes observable behavior.
2. Watch the test fail for the expected reason before writing production code. A test that passes before the change proves nothing.
3. Write the smallest production change that makes the test pass, then refactor with tests green.
4. Tests are part of the change. A pull request without tests for new behavior is incomplete unless the change is docs, styling with visual proof, or configuration.
5. Determinism is mandatory: inject clocks, ids, repositories, and `fetch` rather than relying on real time or network.

## Where tests live

| Layer under test | Location | Style | Doubles |
| --- | --- | --- | --- |
| Domain | `tests/unit/domain/*.test.ts` | Pure function calls | None needed; pass fixed `now` and `id` |
| Ports | No direct tests | Types only | None |
| Use cases | `tests/unit/usecases/*.test.ts` | Class with `execute` | `InMemoryBookRepository`, fixed clock, stub `AiProvider` |
| Infrastructure | `tests/unit/infra/*.test.ts` | Adapter contract tests | Memory `StorageLike`, injected `fetchImpl` |
| Composition | `tests/unit/composition/*.test.ts` | Wiring checks | Explicit `books`, `storage`, `aiProvider`, `now` options |
| UI | `tests/component/*.test.tsx` | Testing Library with user events | `App` accepts a `container` prop built with in-memory repository |
| End to end | `tests/e2e/*.spec.ts` | Playwright against the built app | None; real browser storage |

Vitest picks up `tests/unit/**/*.test.ts` and `tests/component/**/*.test.tsx` in a jsdom environment. Playwright runs `tests/e2e` separately with `pnpm test:e2e`. The current suite reports 63 tests across 8 files.

## Red, green, refactor by layer

### Domain tests

Domain tests describe business rules without mocks. Pass `now` and `id` to make output fully predictable.

```ts
import { describe, expect, it } from 'vitest';
import { DomainError } from '../../../src/domain/errors';
import { createBook, updateBookDetails } from '../../../src/domain/entities/book';

describe('updateBookDetails', () => {
  it('rejects a blank title', () => {
    const book = createBook({ title: 'Draft', id: 'b1', now: new Date('2026-01-01T00:00:00Z') });
    expect(() => updateBookDetails(book, { title: '   ' })).toThrow(DomainError);
  });
});
```

Check for codes, not message text, when asserting failures: `toMatchObject({ code: 'BOOK_TITLE_REQUIRED' })`.

### Use case tests

Construct the real use case with an `InMemoryBookRepository` and a fixed clock. Assert both the returned value and what the repository now stores.

```ts
const clock = () => new Date('2026-12-28T10:00:00Z');
const books = new InMemoryBookRepository();
const createChapter = new AddChapter(books, clock);
await createChapter.execute({ bookId: 'book-1' });
expect((await books.get('book-1'))?.chapters[0]?.title).toBe('Untitled chapter');
```

For the missing-resource path, call the use case with an id that was never saved and assert `UseCaseError` with the expected `code`. For AI suggestions, pass a small stub implementing `AiProvider` that records the request it received and returns a fixed completion.

### Infrastructure tests

- Repositories: save, list, get, replace, remove, deep-copy isolation, corrupt data handling. `tests/unit/infra/repositories.test.ts` exercises both adapters against the same expectations.
- AI provider: inject `fetchImpl` that returns a fake `Response`. Assert URL, method, headers (presence or absence of `Authorization`), body fields, normalized output, HTTP error message, and empty-content error. Never call a real provider in tests.
- Exporter: render representative books (full metadata, missing optional metadata, empty chapters) and assert exact Markdown.

### Component tests

Render `App` with `container={createContainer({ books, now })}` where `books` is an `InMemoryBookRepository`. Interact through accessible queries: `getByRole('button', { name: /new book/i })`, `getByLabelText('Book title')`, `getByLabelText('Chapter text')`. Use `userEvent` for clicks and typing. Assert what the author sees (status text, dialog content, notices) rather than internal hook state.

Component tests in this repo should cover:

- Creating a book and chapter, typing, and seeing content survive a remount when the same container is reused.
- Selection between seeded books and chapters.
- Export dialog open, copy success, clipboard failure notice, Escape to close.
- Download failure notice.
- Blank title restore behavior for book and chapter titles.
- Assistant placeholder copy.

Clipboard tests stub `navigator.clipboard.writeText` or make it reject. Restore any global stubs after each test; `tests/setup.ts` already runs Testing Library cleanup.

### End-to-end tests

Keep Playwright specs few and smoke-level. `tests/e2e/smoke.spec.ts` covers creating a book, writing a chapter, and exporting Markdown through the production build. Add an e2e case only when a flow cannot be trusted at the component level, for example real persistence across a full page reload or native dialog behavior once v0.3 arrives.

## Naming and structure

- File names mirror the unit: `book.test.ts`, `usecases.test.ts`, `openai-compatible-provider.test.ts`.
- `describe` names the unit or feature, for example `describe('ExportBook', ...)` or `describe('App workspace', ...)`.
- `it` states behavior in plain present tense: "throws when the book is missing", "keeps existing fields when the patch is empty".
- One behavior per test. Multiple assertions are fine when they describe the same outcome.
- Arrange, act, assert in that order, with blank lines between phases when the test is longer than a few lines.

## Determinism checklist

- Pass `now` or a clock function. Never assert on `new Date()` output.
- Pass fixed ids in domain tests; do not match generated UUID shapes except in tests dedicated to id generation.
- Use `InMemoryBookRepository` for use case and component tests unless the test is about storage.
- Use fake `fetchImpl` for any AI adapter test.
- Avoid timers. If a test needs one, use fake timers and advance them explicitly.
- Clear `localStorage` between tests that touch jsdom storage.
- Do not depend on test execution order or shared mutable module state.

## Coverage expectations

`pnpm test:coverage` runs Vitest with V8 coverage over `src/domain`, `src/ports`, `src/usecases`, and `src/infra`. Thresholds in `vite.config.ts` are:

| Metric | Threshold |
| --- | --- |
| Lines | 85 |
| Functions | 85 |
| Branches | 80 |
| Statements | 85 |

Thresholds are a floor, not a goal. New branches in domain or use case code need explicit tests even when global coverage already passes. If coverage fails, add tests; lower a threshold only through a reviewed change that explains why.

## What to test for a new feature

1. Domain rule in isolation, including invalid input.
2. Use case happy path with persistence assertion.
3. Use case failure paths with error codes.
4. Adapter contract if a new adapter implements a port.
5. Component behavior for the user path, including the failure notice.
6. A migration or schema test if stored data changes.

## Anti-patterns

- Testing private helpers directly; test through exported functions.
- Snapshotting whole rendered trees for the workspace; assert roles, labels, and text.
- Asserting on CSS class names or token values in behavior tests.
- Mocking the class under test or mocking `BookRepository` when the in-memory adapter is fast and real.
- Live network calls or real API keys in any test.
- Marking tests `.skip` without a linked issue or explanation.

## Definition of done

- [ ] New behavior has a test that failed before the implementation.
- [ ] `pnpm test` passes.
- [ ] `pnpm test:coverage` meets thresholds.
- [ ] `pnpm check` passes (typecheck, lint, CSS lint, format check, tests, build).
- [ ] Rust changes pass `cargo fmt --check`, `cargo clippy -- -D warnings`, and `cargo test` in `src-tauri/`.
- [ ] E2E smoke still passes when the change touches startup, editing, autosave, or export.
- [ ] Public exports added by the change have TSDoc comments.

## Related documents

- [TESTING.md](TESTING.md) for commands, configuration, and current coverage.
- [CODE_REVIEW.md](CODE_REVIEW.md) for how tests are reviewed.
- [CICD.md](CICD.md) for planned automation.
