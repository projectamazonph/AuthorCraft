# Contributing to AuthorCraft

Thanks for helping improve AuthorCraft. This guide covers setup, workflow, and the checks your change must pass.

## Setup

1. Install Node 22+, pnpm 10+, and Rust stable.
2. Install the Tauri 2 system prerequisites for your platform. On Windows that means WebView2 (included in current Windows 10 and 11) and MSVC Build Tools.
3. Run `pnpm install`.
4. Run `pnpm dev` for the web UI or `pnpm tauri dev` for the desktop app.

## Before you change code

- Read [AGENTS.md](AGENTS.md) for architecture and design rules.
- Read [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) and [VOICE_GUIDE.md](VOICE_GUIDE.md) before touching UI or copy.
- Read [docs/SOLID_GUIDELINES.md](docs/SOLID_GUIDELINES.md) and [docs/TESTING.md](docs/TESTING.md).
- Check existing issues before starting larger work. Open an issue for new features so the scope can be agreed first.

## Workflow

1. Create a branch with a `feat/`, `fix/`, `docs/`, or `chore/` prefix.
2. Write or update tests for the behavior. Business rules belong in the domain layer with unit tests.
3. Make the smallest change that satisfies the requirement.
4. Run `pnpm check` and confirm it passes. Rust changes also need `cargo fmt --check`, `cargo clippy -- -D warnings`, and `cargo test` in `src-tauri/`.
5. Update [CHANGELOG.md](CHANGELOG.md) under `Unreleased` for user-facing changes.
6. Update the relevant docs in `docs/` when behavior, scope, or architecture changes.
7. Open a pull request using the template and describe what changed and how you verified it.

## Coding standards

- Dependencies point inward: `domain`, then `ports`, then `usecases`, `infra`, `composition`, `app` and `components`. UI calls use cases, never adapters directly.
- Public code has TSDoc comments with descriptions, `@param`, and `@returns`. See [DOCSTRING_STANDARD.md](DOCSTRING_STANDARD.md).
- Component styles use token variables only. Change tokens in `tokens/authorcraft.tokens.json` and run `pnpm tokens:build`.
- User-facing copy avoids em dashes and banned phrases. Errors state the consequence and the next action.
- No glassmorphism, decorative gradients, blur, emoji, Inter, or font weight 600.

## Commits

Commits use Conventional Commits, for example `feat(export): add docx exporter`. Keep one logical change per commit.

## Security

Do not commit API keys, `.env` files, or credentials. Report vulnerabilities as described in [SECURITY.md](SECURITY.md), not in public issues.

## License

By contributing you agree your work is released under the MIT License in [LICENSE](LICENSE).
