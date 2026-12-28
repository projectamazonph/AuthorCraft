# CLAUDE.md

The working rules for this repository live in [AGENTS.md](AGENTS.md). Read it first and follow it exactly.

Quick reminders:

- Run `pnpm check` before saying work is done. Rust changes also need `cargo fmt --check`, `cargo clippy -- -D warnings`, and `cargo test` in `src-tauri/`.
- Respect the five layers: `domain`, `ports`, `usecases`, `infra`, `composition`. Dependencies point inward.
- Design lock-ins: Phosphor light icons, Space Grotesk and JetBrains Mono, accent `#FF6B35`, surface `#FAF7F2`, no glassmorphism, no gradients, no blur, no emoji, no weight 600.
- Edit `tokens/authorcraft.tokens.json`, never `src/styles/tokens.css`.
- Write TSDoc on public code in the same edit. See [DOCSTRING_STANDARD.md](DOCSTRING_STANDARD.md).
- Follow [VOICE_GUIDE.md](VOICE_GUIDE.md): no em dashes, no banned phrases, errors state consequence and next action.
- Never commit `.ijfw/`, `ijfw/`, `.env` files, or API keys.
- Update [CHANGELOG.md](CHANGELOG.md) and the relevant docs with behavior changes.
