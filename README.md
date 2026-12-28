# AuthorCraft

Write the book you keep meaning to write.

AuthorCraft is a local-first, AI-assisted ebook authoring desktop app for solo authors, coaches, and creators. It keeps your manuscript on your device, gives you a calm writing workspace, and adds an AI assistant that works from your own outline and your own provider key.

> Status: v0.1 in development. The writing workspace works today. AI help arrives in v0.2.

## What works in v0.1

- Book library saved on this device (browser local storage under `authorcraft.library.v1`).
- Inline book title editing that commits on blur or Enter.
- Chapter outline with quick chapter creation.
- Chapter editor that saves every change through a sequential save queue.
- Live chapter and book word counts, plus reading-time estimate in the domain layer.
- Markdown export dialog with preview, `.md` download, and copy to clipboard.
- Assistant pane placeholder marking where AI help will live.

See [docs/MVP.md](docs/MVP.md) for the exact v0.1 scope and [docs/ROADMAP.md](docs/ROADMAP.md) for what comes next.

## Planned roadmap

| Version | Theme | Highlights |
| --- | --- | --- |
| v0.1 | Writing workspace | Library, outline, editor, autosave, Markdown export |
| v0.2 | AI assistant | Bring your own key (OpenAI, Anthropic, Google, OpenRouter, Ollama), streaming drafts, secure key storage |
| v0.3 | Publishing export | DOCX, EPUB, PDF, cover |
| v0.4 | Book bible | Notes, characters, places, continuity context |
| v1.0 | Release | SQLite storage, signed installers, auto-update, accessibility audit |

## Tech stack

- Tauri 2 with a Rust backend (`src-tauri/`)
- React 19, TypeScript, Vite 8
- pnpm package manager
- Style Dictionary tokens in `tokens/authorcraft.tokens.json`, generated to `src/styles/tokens.css`
- Vitest and Testing Library for unit and component tests, Playwright for end-to-end smoke tests
- ESLint 9 with `eslint-plugin-jsdoc` and a local no-AI-slop plugin, Stylelint 16, Prettier 3

## Getting started

Requirements: Node 22+, pnpm 10+, Rust stable, and the Tauri 2 system dependencies for your platform (on Windows, WebView2 and MSVC Build Tools).

```bash
pnpm install
pnpm dev          # web UI in the browser at http://localhost:1420
pnpm tauri dev    # desktop app
```

Useful scripts:

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Run the Vite dev server |
| `pnpm tauri dev` | Run the desktop shell |
| `pnpm tokens:build` | Regenerate CSS variables from the token source |
| `pnpm typecheck` | TypeScript with no emit |
| `pnpm lint` | ESLint |
| `pnpm lint:css` | Stylelint token and color rules |
| `pnpm format:check` | Prettier check |
| `pnpm test` | Unit and component tests |
| `pnpm test:coverage` | Tests with coverage thresholds |
| `pnpm test:e2e` | Playwright smoke tests |
| `pnpm check` | typecheck, lint, lint:css, format:check, test, build |

## Project layout

```text
src/
  domain/        Pure entities, domain errors, services (no framework imports)
  ports/         Interfaces: BookRepository, AiProvider, BookExporter
  usecases/      One class per use case
  infra/         Adapters: in-memory and local storage repositories, OpenAI-compatible provider, Markdown exporter
  composition/   Dependency injection container
  app/           App shell and workspace UI
  components/    UI primitives (Button, EmptyState)
  styles/        Global CSS and generated tokens
tokens/          Design token source of truth
scripts/         Token build and voice checks
tests/           Unit, component, and e2e tests
docs/            Product, architecture, design, and process docs
src-tauri/       Rust desktop backend
```

## Documentation

Start with [AGENTS.md](AGENTS.md) for working rules, then:

- Product: [PRD](docs/PRD.md), [MVP](docs/MVP.md), [Roadmap](docs/ROADMAP.md), [User stories](docs/USER_STORIES.md), [User journeys](docs/USER_JOURNEYS.md), [Sprints](docs/SPRINTS.md)
- Engineering: [Architecture](docs/ARCHITECTURE.md), [Decisions](docs/DECISIONS.md), [Data flow](docs/DATA_FLOW.md), [Integration map](docs/INTEGRATION_MAP.md), [API specification](docs/API_SPECIFICATION.md), [Database schema](docs/DATABASE_SCHEMA.md), [Solid guidelines](docs/SOLID_GUIDELINES.md), [Build spec](docs/BUILD_SPEC.md)
- Quality: [Testing](docs/TESTING.md), [TDD protocol](docs/TDD_PROTOCOL.md), [Code review](docs/CODE_REVIEW.md), [Security](docs/SECURITY.md), [CI/CD](docs/CICD.md)
- Design: [Design system](DESIGN_SYSTEM.md), [UI components](docs/UI_COMPONENTS.md), [Wireframes](docs/UI_WIREFRAMES.md), [Accessibility](docs/ACCESSIBILITY.md), [UX writing](docs/UX_WRITING.md)
- Standards: [Docstring standard](DOCSTRING_STANDARD.md), [Voice guide](VOICE_GUIDE.md), [Operating guidelines](OPERATING_GUIDELINES.md)
- Logs: [Changelog](CHANGELOG.md), [Build log](docs/BUILD_LOG.md), [Error log](docs/ERROR_LOG.md), [Session log](SESSION-LOG.md)

## License

MIT. See [LICENSE](LICENSE).
