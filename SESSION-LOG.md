# Session Log

Append-only record of working sessions. Newest entry at the top.

## 2026-12-28: CI fixes and dependency triage

- Fixed the CI web job: pnpm setup now reads `packageManager`, and the Playwright server and timeouts are bounded.
- Scoped the export dialog close locator with `exact: true` after the smoke test failed on an ambiguous match.
- Triaged five Dependabot pull requests: merged globals 17.15.1, @fontsource/jetbrains-mono 6.0.0, and eslint-plugin-jsdoc 65.10.1; applied eslint-plugin-react-refresh 0.5.8 and @fontsource/space-grotesk 6.0.0 on main and closed their pull requests.
- Verified: `pnpm check` passes, 63 tests across 8 files pass, hosted CI run `52386753709` on main passed in the web, rust, and voice jobs, and the gitleaks scan passed. No open pull requests remain.
- Open items: delete and reorder actions, then v0.2 assistant wiring and secure key storage.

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
