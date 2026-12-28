## Summary

Describe what changed and why in two or three sentences.

## Linked issue

Closes #

## Type of change

- [ ] Feature (`feat`)
- [ ] Fix (`fix`)
- [ ] Documentation (`docs`)
- [ ] Tests (`test`)
- [ ] Refactor (`refactor`)
- [ ] Chore or CI (`chore`, `ci`)

## How it was verified

- [ ] `pnpm check` passes
- [ ] `node scripts/check-voice.mjs` passes
- [ ] Rust checks pass when `src-tauri/` changed (`cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test`)

Describe any manual verification.

## Checklist

- [ ] Business rules live in `src/domain/` or `src/usecases/` and respect layer boundaries
- [ ] Public code has TSDoc comments
- [ ] Styles use token variables only and follow the design lock-ins
- [ ] Copy follows the voice guide: no em dashes, no banned phrases, errors state consequence and action
- [ ] Tests cover the new behavior
- [ ] `CHANGELOG.md` updated under `Unreleased` for user-facing changes
- [ ] Relevant docs in `docs/` updated
- [ ] No secrets, `.env` files, or local tool memory folders committed

## Screenshots

Include before and after images for UI changes.
