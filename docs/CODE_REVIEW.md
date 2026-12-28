# Code Review

What reviewers check in AuthorCraft pull requests, and what authors must provide before requesting review. The goal is fast reviews that protect the layered architecture, the voice and design rules, and user data. Related: [SOLID_GUIDELINES.md](SOLID_GUIDELINES.md), [TDD_PROTOCOL.md](TDD_PROTOCOL.md), [SECURITY.md](SECURITY.md), [TESTING.md](TESTING.md).

## Author checklist before requesting review

- [ ] The change has one purpose and a Conventional Commit style title (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`, `ci:`).
- [ ] `pnpm check` passes locally. `pnpm test:e2e` passes if startup, editing, autosave, or export changed.
- [ ] Rust changes pass `cargo fmt --check`, `cargo clippy -- -D warnings`, and `cargo test` in `src-tauri/`.
- [ ] New behavior has tests written first or alongside the code. Bug fixes include a regression test that fails without the fix.
- [ ] Public exports added or changed have TSDoc with description, parameter descriptions, and returns description.
- [ ] `CHANGELOG.md` is updated under `Unreleased` for user-facing changes.
- [ ] Relevant docs in `docs/` are updated when behavior, scope, architecture, or storage changes.
- [ ] New decisions that change architecture, storage, security, or dependencies are recorded as ADRs in [DECISIONS.md](DECISIONS.md).
- [ ] No secrets, `.env` files, API keys, `.ijfw/`, `ijfw/`, build output, or `node_modules` are committed.
- [ ] The pull request description states what changed, why, how it was verified, and any known limits or follow-ups.

## Review priorities

Review in this order:

1. Correctness of business rules and data safety.
2. Architecture and dependency direction.
3. Tests: do they prove the behavior and failure paths?
4. Security and privacy impact.
5. Error messages and user-facing copy.
6. Design system compliance and accessibility.
7. Readability and naming.

Formatting and lint issues should be caught by tooling, not by reviewers. If `pnpm check` fails, return the pull request without a full review.

## Layer-by-layer review guide

| Layer | Look for | Reject when |
| --- | --- | --- |
| Domain (`src/domain`) | Pure functions, new objects returned, invariants enforced, no framework imports | React, storage, network, Tauri, or `Date.now()` hidden in logic without injection |
| Ports (`src/ports`) | Small interfaces, contract comments | Implementation code or adapter-specific methods added |
| Use cases (`src/usecases`) | One action per class, loads resource, applies domain rule, saves, returns result | Direct adapter construction, UI concerns, swallowed errors, plain string throws |
| Infrastructure (`src/infra`) | Contract parity across adapters, deep copies, readable error messages, no secret logging | Port behavior altered for one adapter, keys logged or persisted, network calls without injection |
| Composition (`src/composition`) | Explicit wiring, optional overrides for tests | Business logic or UI state in the container |
| UI (`src/app`, `src/components`) | Calls use cases, handles errors through `describeError`, accessible names and roles | Direct `localStorage`, `fetch`, or Tauri calls, raw hex colors, hardcoded fonts |
| CSS (`src/styles`, `*.css`) | Token variables only, weights 400/500/700, light Phosphor icons | Hex or rgb colors, gradients, blur, `backdrop-filter`, glassmorphism, emoji, Inter or system font stacks |
| Rust (`src-tauri`) | Narrow commands, serializable return types, no blocking work on the main thread for long tasks | Unvalidated paths, overly broad capabilities, new plugins without an ADR |

## Architecture review questions

- Does the change keep dependencies pointing inward? Check imports for `src/infra` inside domain, ports, or use cases.
- If a new capability is introduced, is it behind a port with the adapter in `src/infra` and wiring in `container.ts`?
- Would a new exporter, provider, or repository require editing existing use case logic? If so, the abstraction is leaking; see [SOLID_GUIDELINES.md](SOLID_GUIDELINES.md).
- Are the six existing `AppContainer` services still sufficient, or is a new use case justified?
- Does the change respect [DATA_FLOW.md](DATA_FLOW.md), especially the sequential save queue and active-chapter guard?

## Test review questions

- Does each test name describe behavior, and does it assert one outcome?
- Are failures asserted by error code rather than message text?
- Do tests avoid real clocks, real network, and shared mutable state?
- Is there a test for the failure path (missing book, missing chapter, storage failure, provider rejection) as well as the happy path?
- For UI changes, does the test query by role or label instead of CSS class or test id?
- Do new adapters satisfy the same contract as existing ones (missing-id remove succeeds, returned values are copies)?
- Are coverage thresholds still met without lowering them?

## Copy and voice review

User-facing copy includes UI labels, placeholders, empty states, notices, error messages, and export text.

- Plain, specific sentences. State the consequence and the next action.
- No em dash characters (U+2014 or U+2013). Use commas, colons, parentheses, or separate sentences.
- None of the phrases in `tools/eslint-plugin-no-ai-slop/banned-phrases.json`.
- No emoji in the interface.
- Errors never blame the author and never start with "Oops".
- Button labels are short, three words or fewer where practical.
- The assistant placeholder copy stays accurate to what exists: AI is not live in v0.1.

ESLint enforces the phrase list and U+2014 in `src/` strings and JSX. Docs are reviewed by people.

## Security review triggers

Request a security-focused review when a change touches any of the following:

- Outbound network requests, new base URLs, or CSP entries in `src-tauri/tauri.conf.json`.
- API key input, storage, transmission, or logging.
- Tauri commands, plugins, or capabilities in `src-tauri/`.
- File system access, export paths, or native dialogs.
- Storage schema changes or migration from localStorage to SQLite.
- Dependencies added to `package.json` or `Cargo.toml`.

Security review must confirm:

- No secret is written to `localStorage`, SQLite, logs, or error messages.
- Planned network calls happen only after explicit author action and only to the configured provider.
- The webview never receives a stored key back after saving it to the keychain (planned v0.2).
- New commands validate inputs and grant the narrowest capability.
- Errors shown to authors do not include response bodies that might echo credentials.

Full model: [SECURITY.md](SECURITY.md).

## Design and accessibility review

- Colors, spacing, radii, shadows, and motion come from CSS variables in `src/styles/tokens.css`, generated from `tokens/authorcraft.tokens.json`. Never edit generated tokens by hand; edit the token source and run `pnpm tokens:build`.
- Type weights are limited to 400, 500, and 700. Do not use 600.
- Shadows are one of the three token levels and are never stacked.
- Icons are Phosphor with `weight="light"`; decorative icons are hidden from assistive technology.
- Interactive controls are real buttons or inputs with accessible names. The export dialog uses `role="dialog"`, `aria-modal="true"`, and closes on Escape.
- Focus styles remain visible; do not remove outlines without a replacement.
- Do not introduce banned visual patterns: glassmorphism, decorative gradients, blur or `backdrop-filter`, emoji.
- Copy and structure stay within the design token scales (type 12 to 64, spacing 4 to 128, radii 0 to 9999).

## Blocking versus non-blocking feedback

Blocking (must fix before merge):

- Failing checks, missing tests for new behavior, or lowered coverage thresholds without justification.
- Layer violations or business logic in the wrong layer.
- Data loss risk, secret exposure, or security regression.
- Incorrect author-facing behavior or misleading copy.
- Missing ADR for a decision that changes architecture, storage, or security posture.
- Stylelint or ESLint violations, including banned phrases or raw colors.

Non-blocking (suggestions or follow-ups):

- Naming preferences that do not affect clarity.
- Refactors that can be deferred, such as extracting hooks from `App.tsx`.
- Additional test cases beyond the behavior changed, unless a realistic failure path is untested.
- Documentation polish that does not leave incorrect information.

Label comments `nit:` for optional suggestions and `blocking:` when merge must wait. If reviewer and author disagree on architecture, record the outcome as an ADR or a follow-up issue rather than leaving it in a comment thread.

## Reviewing documentation-only changes

- Links use relative paths and resolve within `docs/`.
- Built features and Planned features are labeled accurately.
- Test counts and commands match the repository; do not add counts beyond what exists.
- No em dash characters, no banned phrases, no emoji.
- Code snippets and signatures match source files.

## Merge criteria

A pull request is ready to merge when:

1. All required checks pass (locally, and in the CI workflow).
2. At least one reviewer approves.
3. Every blocking comment is resolved or explicitly deferred with the reviewer's agreement.
4. The pull request title and description still describe the final diff.
5. Commits are squashed or organized so history messages follow Conventional Commits.

## Related documents

- [SOLID_GUIDELINES.md](SOLID_GUIDELINES.md) for layer rules and extension patterns.
- [TDD_PROTOCOL.md](TDD_PROTOCOL.md) for test expectations.
- [SECURITY.md](SECURITY.md) for the threat model and key handling rules.
- [CICD.md](CICD.md) for pull request checks.
