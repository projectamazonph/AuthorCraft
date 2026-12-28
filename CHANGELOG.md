# Changelog

All notable changes to AuthorCraft are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Planned

- v0.2 AI assistant: provider settings, secure key storage, streaming drafts, prompt context from the outline.
- v0.3 publishing export: DOCX, EPUB, PDF, and cover.
- Delete and reorder books and chapters in the UI.
- Move the library from local storage to SQLite.

## [0.1.0] - 2026-12-28

### Added

- Tauri 2 desktop shell with React 19, TypeScript, Vite 8, and pnpm.
- Design token source of truth in `tokens/authorcraft.tokens.json` with a Style Dictionary build to CSS variables.
- Five-layer architecture: domain entities and word-count service, ports for book repository, AI provider, and book exporter, use cases (CreateBook, ListBooks, UpdateBookDetails, AddChapter, SaveChapter, ExportBook, SuggestChapterDraft), adapters, and a composition container.
- Local-first book library with create, select, and inline rename.
- Chapter outline with add chapter and sequential positions.
- Chapter editor with title, body, and save-on-every-change through a sequential save queue.
- Live chapter and book word counts and a "Saving" / "Saved to this device" status bar.
- Markdown export dialog with slugified filename, preview, `.md` download, and copy to clipboard.
- Assistant pane placeholder for v0.2.
- OpenAI-compatible AI provider adapter and chapter draft prompt builder behind ports, not wired to the UI.
- Project standards: `AGENTS.md`, `CLAUDE.md`, `DESIGN_SYSTEM.md`, `DOCSTRING_STANDARD.md`, `VOICE_GUIDE.md`, `OPERATING_GUIDELINES.md`, `BOOTSTRAP.md`.
- Docs suite under `docs/` covering product, architecture, design, testing, security, and delivery.
- Quality tooling: ESLint with JSDoc and no-AI-slop plugins, Stylelint token rules, Prettier, Vitest with coverage thresholds, Playwright smoke test, voice check script, GitHub Actions CI, gitleaks config, Dependabot, issue templates, and pull request template.
