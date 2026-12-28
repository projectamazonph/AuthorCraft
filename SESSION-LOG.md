# Session Log

Append-only record of working sessions. Newest entry at the top.

## 2026-12-28: Bootstrap and v0.1 writing workspace

- Created the public repository `projectamazonph/AuthorCraft`.
- Scaffolded Tauri 2 with React, TypeScript, Vite, and pnpm.
- Defined product scope for v0.1 through v1.0 and wrote the PRD, MVP, and roadmap.
- Built the design token source and Style Dictionary pipeline to `src/styles/tokens.css`.
- Implemented the five-layer codebase: domain, ports, use cases, adapters, composition, UI.
- Built the writing workspace UI: library, outline, editor with save-on-change, word counts, Markdown export dialog, assistant placeholder.
- Added the OpenAI-compatible provider adapter and chapter draft prompt builder behind ports, not wired to the UI.
- Added tooling: ESLint with JSDoc and no-AI-slop plugins, Stylelint, Prettier, Vitest with coverage thresholds, Playwright smoke test, voice check, Vale config, CI workflows, gitleaks, Dependabot, issue templates.
- Wrote root standards and the docs suite.
- Verified: `pnpm check` passes; 63 tests across 8 files pass. Rust checks tracked in [docs/BUILD_LOG.md](docs/BUILD_LOG.md).

## Format for new entries

```markdown
## YYYY-MM-DD: Short title

- What changed.
- What was verified and how.
- Open items or risks.
```
