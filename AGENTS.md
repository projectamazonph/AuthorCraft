# AGENTS.md

Working rules for every AI agent and human contributor in this repository. Read this file before changing code, docs, or configuration.

## Product in one paragraph

AuthorCraft is a local-first, AI-assisted ebook authoring desktop app for solo authors, coaches, and creators. The tagline is "Write the book you keep meaning to write." v0.1 is the writing workspace. v0.2 adds a bring-your-own-key AI assistant. v0.3 adds publishing export. v0.4 adds the book bible. See [docs/PRD.md](docs/PRD.md) and [docs/ROADMAP.md](docs/ROADMAP.md).

## Stack

- Desktop shell: Tauri 2 with Rust in `src-tauri/`.
- UI: React 19, TypeScript, Vite 8, pnpm.
- Tokens: `tokens/authorcraft.tokens.json` built by `scripts/build-tokens.mjs` into `src/styles/tokens.css`.
- Tests: Vitest 4, Testing Library, jsdom for unit and component tests; Playwright for e2e smoke.
- Quality: ESLint 9 (with `eslint-plugin-jsdoc` and the local `no-ai-slop` plugin), Stylelint 16, Prettier 3, and `scripts/check-voice.mjs`.

## Architecture rules

The code follows five SOLID layers. Dependencies point inward only.

1. `src/domain/` holds pure entities, value logic, domain errors, and domain services. No React, no browser storage, no network, no Tauri imports.
2. `src/ports/` holds interfaces only. No implementation code.
3. `src/usecases/` holds one class per use case. Use cases depend on ports, never on concrete adapters.
4. `src/infra/` holds adapters that implement ports (repositories, AI providers, exporters).
5. `src/composition/` wires adapters to use cases. `src/app/` and `src/components/` hold UI only. UI calls use cases, never storage or network directly.

Do not import from `infra/` or `app/` inside `domain/`, `ports/`, or `usecases/`. Put new business rules in the domain layer first. See [docs/SOLID_GUIDELINES.md](docs/SOLID_GUIDELINES.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Design lock-ins

These are accepted decisions and change only through a new ADR in [docs/DECISIONS.md](docs/DECISIONS.md).

- Icons: Phosphor (`@phosphor-icons/react`) with `weight="light"` only.
- Fonts: Space Grotesk for display and body, JetBrains Mono for code and data. Never add Inter or a system font stack.
- Accent: `#FF6B35`. Surface base: `#FAF7F2`. Full table in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).
- No glassmorphism, no decorative gradients, no blur or `backdrop-filter`, no emoji in the UI.
- No font weight 600. Use 400, 500, or 700.
- Component CSS uses token variables only. Raw hex, `rgb()`, `hsl()`, and gradients fail Stylelint.
- Never edit `src/styles/tokens.css` by hand. Edit `tokens/authorcraft.tokens.json` and run `pnpm tokens:build`.

## Quality gates

Run `pnpm check` before claiming work is done. It runs typecheck, lint, lint:css, format:check, test, and build. Rust changes also need `cargo fmt --check`, `cargo clippy -- -D warnings`, and `cargo test` inside `src-tauri/`.

- Every public function, class, method, and exported arrow function needs a TSDoc comment with description, `@param`, and `@returns`. Write the docstring in the same edit as the code. See [DOCSTRING_STANDARD.md](DOCSTRING_STANDARD.md).
- User-facing errors state the consequence and the next action. They never blame the user and never start with "Oops".
- Copy follows [VOICE_GUIDE.md](VOICE_GUIDE.md). No em dashes and none of the phrases in `tools/eslint-plugin-no-ai-slop/banned-phrases.json`.
- New behavior needs tests first or alongside the change. See [docs/TDD_PROTOCOL.md](docs/TDD_PROTOCOL.md).

## Common commands

```bash
pnpm dev
pnpm tauri dev
pnpm tokens:build
pnpm check
pnpm test:coverage
pnpm test:e2e
node scripts/check-voice.mjs
```

## Repository conventions

- Commits follow Conventional Commits: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`, `ci:`.
- Branch names use `feat/`, `fix/`, `docs/`, or `chore/` prefixes.
- Never commit `.ijfw/`, `ijfw/`, `.env` files, API keys, or generated build output. Local tool memory folders stay untracked.
- Update [CHANGELOG.md](CHANGELOG.md) under `Unreleased` for user-facing changes.
- Update the relevant doc in `docs/` when behavior, scope, or architecture changes.
- Session handoff notes go in [SESSION-HANDOVER.md](SESSION-HANDOVER.md). Use [NEXT-SESSION-PROMPT.md](NEXT-SESSION-PROMPT.md) to start the next session.

## Current state and limits

- Storage is local storage under `authorcraft.library.v1` behind the `BookRepository` port. SQLite is planned.
- The assistant pane is a v0.2 placeholder. `AiProvider`, `OpenAiCompatibleProvider`, and `SuggestChapterDraft` exist and are tested, but no UI calls them and no API keys are stored yet.
- Markdown is the only export format. DOCX, EPUB, and PDF are planned for v0.3.
- Deleting books and chapters is supported by the repository but has no UI yet.
- The Skill and tooling guardrail for voice is enforced by `node scripts/check-voice.mjs` and ESLint; Vale is optional locally.

## Where to look

| Topic | File |
| --- | --- |
| Product requirements | [docs/PRD.md](docs/PRD.md) |
| v0.1 scope | [docs/MVP.md](docs/MVP.md) |
| Architecture and layers | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Decisions | [docs/DECISIONS.md](docs/DECISIONS.md) |
| Testing | [docs/TESTING.md](docs/TESTING.md) |
| Security | [docs/SECURITY.md](docs/SECURITY.md) |
| CI/CD | [docs/CICD.md](docs/CICD.md) |
| Design system | [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) |
| Voice | [VOICE_GUIDE.md](VOICE_GUIDE.md) |
| Docstrings | [DOCSTRING_STANDARD.md](DOCSTRING_STANDARD.md) |
| Operating rules | [OPERATING_GUIDELINES.md](OPERATING_GUIDELINES.md) |
