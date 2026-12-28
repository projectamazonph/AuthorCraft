# Architecture Decisions

Architecture Decision Records (ADRs) for AuthorCraft. Each record states the context, the decision, and the consequences. All records below have status Accepted. Dates are December 2026 unless noted. When a decision changes, add a new record that supersedes the old one instead of rewriting history. Related: [ARCHITECTURE.md](ARCHITECTURE.md), [SOLID_GUIDELINES.md](SOLID_GUIDELINES.md), [SECURITY.md](SECURITY.md).

## ADR-001: Local-first storage in localStorage for v0.1

**Status:** Accepted (December 2026)

**Context:** v0.1 needs persistence today with no database dependency in the webview or Rust shell. The author's library must survive reloads and stay on the device.

**Decision:** Store the full library as a JSON array under the `localStorage` key `authorcraft.library.v1`, accessed only through the `BookRepository` port. Provide an `InMemoryBookRepository` for tests and as a fallback when browser storage is unavailable.

**Consequences:**

- No native dependency or migration step is needed for v0.1.
- The whole library is rewritten on every save, which is acceptable for small manuscripts but will not scale indefinitely.
- Storage is not encrypted and is scoped to the webview's origin.
- A SQLite adapter can replace it later without changing use cases or UI code.

## ADR-002: Five SOLID layers with one composition root

**Status:** Accepted (December 2026)

**Context:** The app will grow from a writing workspace into AI features and multiple export formats. Business rules must stay testable without React, Tauri, or a browser.

**Decision:** Organize `src/` into domain, ports, use cases, infrastructure, and composition. Dependencies point inward. `src/composition/container.ts` is the only module that constructs concrete adapters and is the only wiring point for the UI.

**Consequences:**

- Domain and use case tests run in milliseconds with in-memory doubles.
- Adding an adapter means adding a file in `src/infra` and one line in the container.
- Contributors must respect import boundaries during review; see [SOLID_GUIDELINES.md](SOLID_GUIDELINES.md).

## ADR-003: Framework-free domain and one class per use case

**Status:** Accepted (December 2026)

**Context:** Entity rules such as blank title rejection and chapter ordering must not depend on React state or storage quirks.

**Decision:** Keep `src/domain` pure: entities as plain TypeScript types, state changes as pure functions, errors as `DomainError`. Implement each author action as a single use case class with an `execute` method in `src/usecases`.

**Consequences:**

- Domain tests cover invariants directly without mocks.
- Use cases stay small and read like a transaction script over ports.
- Shared helper logic that does not belong to one entity goes into `src/domain/services`.

## ADR-004: Tauri 2 with React 19, TypeScript, Vite 8, and pnpm

**Status:** Accepted (December 2026)

**Context:** AuthorCraft targets desktop installs on Windows, macOS, and Linux with a small bundle and a web-based editor UI.

**Decision:** Use Tauri 2 (Rust) as the desktop shell, React 19 with TypeScript in strict mode, Vite 8 for dev and build, and pnpm as the only package manager. Keep the Rust surface minimal until native capabilities are needed.

**Consequences:**

- The frontend runs in a browser for fast development and Playwright tests.
- Native features (SQLite, keychain, filesystem export) arrive as Tauri commands and plugins behind ports.
- Lockfiles for pnpm and Cargo are committed; CI installs with frozen lockfiles.

## ADR-005: Error model with stable codes and readable messages

**Status:** Accepted (December 2026)

**Context:** Errors cross layers. The UI needs a sentence to show the author, and tests need a stable way to identify failure kinds.

**Decision:** Define `DomainError` for broken business rules and `UseCaseError` for missing resources or unavailable capabilities. Both carry a `code` string and a readable `message`. Infrastructure adapters throw `Error` with actionable text. The UI maps any thrown value through `describeError` and shows the message.

**Consequences:**

- Tests assert on error codes rather than message wording.
- Messages follow the voice guide: state the consequence and the next step, never blame the author.
- Future localization can key off codes when messages move to a message catalog.

## ADR-006: Port and adapter boundaries for persistence, AI, and export

**Status:** Accepted (December 2026)

**Context:** Each capability has multiple expected implementations: storage (memory, localStorage, SQLite), AI (OpenAI, Anthropic, Google, OpenRouter, Ollama), and export (Markdown, DOCX, EPUB, PDF).

**Decision:** Define narrow ports in `src/ports`: `BookRepository`, `AiProvider`, and `BookExporter`. Put every implementation in `src/infra` and register it in the container.

**Consequences:**

- Feasibility of each provider is tested at the adapter level with injected `fetch`.
- Unsupported export formats fail in the use case with `UNSUPPORTED_EXPORT_FORMAT` instead of reaching the UI.
- The UI never imports `src/infra`.

## ADR-007: Save every change through a sequential save queue

**Status:** Accepted (December 2026)

**Context:** Authors type continuously. Losing edits on navigation or reload is unacceptable, and overlapping writes could persist stale state.

**Decision:** Persist chapter title and content on each change. Chain save promises through a ref-held queue in `App.tsx` so writes execute in order. Show `Saving` while a save is pending and `Saved to this device` after the active chapter's save resolves with no newer pending work.

**Consequences:**

- Every keystroke triggers `SaveChapter.execute` and a full-library write in v0.1.
- There is no explicit dirty flag or unload guard; the queue drains quickly because localStorage writes are synchronous under the async wrapper.
- When SQLite or larger manuscripts arrive, debouncing belongs in the UI or a use case, not in the domain.

## ADR-008: AI provider code is isolated and not wired in v0.1

**Status:** Accepted (December 2026)

**Context:** v0.2 introduces bring-your-own-key AI. Shipping a half-wired assistant in v0.1 would create security questions about key storage before the keychain design exists.

**Decision:** Implement `AiProvider`, `OpenAiCompatibleProvider`, `SuggestChapterDraft`, and `buildChapterPrompt` with tests. Expose `suggestChapterDraft` on `AppContainer` only when an `aiProvider` option is passed. Show a static placeholder in the assistant pane reading "AI help arrives in v0.2".

**Consequences:**

- The prompt shape (outline, current chapter, last 6000 characters, optional instruction) is settled and tested before UI work starts.
- No API key is accepted, stored, or transmitted by the app in v0.1.
- v0.2 must add keychain storage, settings UI, streaming, and provider adapters for Anthropic, Google, and Ollama.

## ADR-009: OpenAI-compatible chat completions as the first AI adapter

**Status:** Accepted (December 2026)

**Context:** The first adapter should cover as many providers as possible without custom code per vendor.

**Decision:** Implement `OpenAiCompatibleProvider` against `POST {baseUrl}/chat/completions` with a bearer token when an API key is present. Support optional `temperature` and `max_tokens` fields and inject `fetchImpl` for tests.

**Consequences:**

- OpenAI, OpenRouter, and Ollama's OpenAI-compatible endpoint can be reached with configuration only.
- Anthropic and Google native APIs need separate adapters in v0.2.
- Streaming is not supported yet; the adapter returns one complete response.

## ADR-010: Markdown as the only export format in v0.1

**Status:** Accepted (December 2026)

**Context:** Authors need a way to move manuscripts into other tools before rich publishing formats exist.

**Decision:** Implement `MarkdownBookExporter` behind `BookExporter`. `ExportBook` produces a filename by slugifying the book title, falling back to `untitled-book`, and the UI offers preview, Blob download, and clipboard copy.

**Consequences:**

- DOCX, EPUB, and PDF requests fail cleanly with `UNSUPPORTED_EXPORT_FORMAT` until adapters exist (v0.3).
- The export contract returns text; binary formats will need a contract extension (for example bytes or a file path) when v0.3 starts.

## ADR-011: Design tokens through Style Dictionary and lint-enforced style rules

**Status:** Accepted (December 2026)

**Context:** The visual identity relies on a warm paper palette, fixed type and spacing scales, and a ban on generic template styling.

**Decision:** Treat `tokens/authorcraft.tokens.json` as the single source of truth. Generate `src/styles/tokens.css` with Style Dictionary v5 via `pnpm tokens:build`. Enforce token usage with Stylelint rules that reject hex colors, named colors, rgb/hsl functions, gradients, blur, `backdrop-filter`, and hardcoded font families. Use Phosphor icons at light weight and self-hosted Space Grotesk and JetBrains Mono.

**Consequences:**

- Raw color values in component CSS fail `pnpm lint:css`.
- `src/styles/tokens.css` is generated and must not be edited by hand.
- The token file's own description uses a plain hyphen, which keeps it consistent with the punctuation rules.

## ADR-012: Local lint plugin for voice rules

**Status:** Accepted (December 2026)

**Context:** Banned filler phrases and em dashes were appearing in interface copy. Style guidance alone did not catch them during development.

**Decision:** Add `tools/eslint-plugin-no-ai-slop` with two rules: `no-ai-slop/no-ai-slop` checks string literals, template elements, and JSX text against `banned-phrases.json`; `no-ai-slop/no-em-dash` rejects U+2014 in copy. Keep the rules off in test files.

**Consequences:**

- Failing copy blocks `pnpm lint` and therefore `pnpm check`.
- The ESLint rules check source copy. Documentation and source are also checked by `scripts/check-voice.mjs` in the CI voice job.

## ADR-013: No delete or reorder UI in v0.1

**Status:** Accepted (December 2026)

**Context:** Deletion and reordering need confirmation, undo, and keyboard patterns that are not designed yet. Shipping an accidental-data-loss path before those patterns exist is riskier than deferring them.

**Decision:** Implement `BookRepository.remove` in both repositories and test it, but expose no delete or reorder controls in the v0.1 UI. Chapters append at the end of the outline with sequential positions.

**Consequences:**

- Users cannot remove books or chapters from the interface yet.
- The domain model already stores `position`, so reordering can be added as a domain function plus a use case without a schema change.

## ADR-014: SQLite deferred to v1.0

**Status:** Accepted (December 2026)

**Context:** localStorage is adequate for v0.1 but lacks transactions, size guarantees, and durability controls for large manuscripts and book-bible data.

**Decision:** Keep localStorage for v0.1 through v0.4 and move to SQLite behind `BookRepository` in v1.0, with a one-time import from the v1 JSON library. The target schema is documented as Planned in [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md).

**Consequences:**

- v0.1 through v0.4 must avoid leaning on localStorage features that SQLite cannot express.
- v1.0 needs a migration command, a schema version marker, and tests that import real v1 library payloads.

## ADR-015: CI as three jobs plus a secret scan

**Status:** Accepted (December 2026)

**Context:** Quality checks exist as local scripts, and the team wants deterministic pull request gating.

**Decision:** Add a GitHub Actions workflow at `.github/workflows/ci.yml` with a web job (frozen install, tokens drift check, typecheck, lint, lint:css, format check, coverage, build, Playwright e2e), a Rust job (fmt, clippy with warnings denied, test), and a voice job running `node scripts/check-voice.mjs`. A separate `.github/workflows/security.yml` runs gitleaks.

**Consequences:**

- The workflows and voice script are committed. Their first real run happens on the first push to GitHub.
- `pnpm check` plus Rust checks remain the local equivalent of CI.
- Release builds and signing are still future work (v1.0). See [CICD.md](CICD.md).

## Related documents

- [ARCHITECTURE.md](ARCHITECTURE.md): structure that these decisions produce.
- [DATA_FLOW.md](DATA_FLOW.md): runtime behavior of autosave, export, and AI suggestion paths.
- [SECURITY.md](SECURITY.md): threat model and planned key handling.
