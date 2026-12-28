# BOOTSTRAP.md

How AuthorCraft was started and how to bring a fresh clone to a working state.

## Bootstrap record

- Date: 2026-12-28
- Repository: https://github.com/projectamazonph/AuthorCraft
- Owner: Ryan Roland Dabao (projectamazonph)
- License: MIT
- Profile: production-leaning greenfield bootstrap with real quality enforcement from day one.

## What was chosen and why

| Area | Choice | Reason |
| --- | --- | --- |
| Shell | Tauri 2 | Small signed installers, Rust backend, system webview, good Windows support |
| UI | React 19, TypeScript, Vite 8 | Mature ecosystem, fast feedback, strong typing |
| Package manager | pnpm | Fast, strict, lockfile pinned |
| Local storage | Local storage behind `BookRepository` | Zero setup for v0.1, SQLite planned for v1.0 without changing use cases |
| AI access | Port plus OpenAI-compatible adapter | One adapter covers OpenAI, OpenRouter, and local Ollama; Anthropic and Google adapters join in v0.2 |
| Design tokens | Style Dictionary from `tokens/authorcraft.tokens.json` | One source of truth for CSS variables and future platforms |
| Tests | Vitest, Testing Library, Playwright | Fast unit and component tests plus real browser smoke tests |

## Fresh clone setup

```bash
pnpm install
pnpm tokens:build
pnpm check
pnpm tauri dev
```

Requirements: Node 22+, pnpm 10+, Rust stable, Tauri 2 OS prerequisites (WebView2 and MSVC Build Tools on Windows).

## Baseline files

- Rules: `AGENTS.md`, `CLAUDE.md`, `OPERATING_GUIDELINES.md`, `CONTRIBUTING.md`.
- Standards: `DESIGN_SYSTEM.md`, `DOCSTRING_STANDARD.md`, `VOICE_GUIDE.md`.
- Product and engineering docs: `docs/`.
- Session continuity: `SESSION-LOG.md`, `SESSION-HANDOVER.md`, `NEXT-SESSION-PROMPT.md`.
- Config: `eslint.config.mjs`, `stylelint.config.mjs`, `prettier.config.mjs`, `.gitleaks.toml`, `.vale.ini`, `.github/`.
- Tokens: `tokens/authorcraft.tokens.json`, `scripts/build-tokens.mjs`.

## Deliberate omissions in v0.1

- No telemetry, no accounts, no cloud sync.
- No AI calls from the UI until keys can be stored securely in the OS keychain (v0.2).
- No DOCX, EPUB, or PDF export until the exporters and tests exist (v0.3).
- No auto-update until releases are signed (v1.0).
