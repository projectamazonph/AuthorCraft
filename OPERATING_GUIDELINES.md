# Operating Guidelines

How work gets planned, built, checked, and handed off in this repository. These rules apply to humans and AI agents equally.

## 1. Start from the requirement

Read the issue or user request and restate the outcome in one or two sentences. If the request conflicts with a locked decision in [docs/DECISIONS.md](docs/DECISIONS.md), stop and propose an ADR instead of silently changing course. Do not expand scope without agreement.

## 2. Check the current state first

- Read `git status` and the files you plan to touch.
- Read the relevant docs and tests before editing.
- Do not overwrite or delete work you do not understand. If something looks like unrelated user work, leave it and mention it.

## 3. Plan small steps

Break the work into steps that each leave the repository in a working state. For features, write the user story and acceptance criteria or point to them in [docs/USER_STORIES.md](docs/USER_STORIES.md). Keep one logical change per commit.

## 4. Layer discipline

- Business rules go in `src/domain/` with unit tests.
- Interfaces go in `src/ports/` and contain no logic.
- One class per use case in `src/usecases/`.
- Adapters in `src/infra/` implement ports.
- `src/composition/container.ts` wires everything. UI components receive the container or use cases.
- Never import `infra/` or `app/` from inner layers.

## 5. Design and copy lock-ins

- Tokens only. Edit `tokens/authorcraft.tokens.json` and run `pnpm tokens:build`.
- Phosphor light icons, Space Grotesk, JetBrains Mono, accent `#FF6B35`, surface `#FAF7F2`.
- No glassmorphism, decorative gradients, blur, emoji, Inter, or weight 600.
- Copy follows [VOICE_GUIDE.md](VOICE_GUIDE.md). Errors state the consequence and the next action.

## 6. Documentation in the same change

Every public symbol has TSDoc written in the same edit as the code. Behavior changes update the matching doc in `docs/` and add a line to [CHANGELOG.md](CHANGELOG.md) under `Unreleased`. Architecture decisions get a numbered ADR.

## 7. Quality gate

Run before claiming completion:

```bash
pnpm check                         # typecheck, lint, lint:css, format:check, test, build
node scripts/check-voice.mjs       # banned phrases and em dashes
cd src-tauri && cargo fmt --check && cargo clippy -- -D warnings && cargo test
```

Report the actual result of each command. A check that was not run is listed as not run, never as passing.

## 8. Security and privacy

Never commit secrets, `.env` files, or user manuscripts. `.ijfw/` and `ijfw/` are local tool memory and stay untracked. API keys belong in the OS keychain, never in local storage, logs, or error messages. Manuscript text is sent to an AI provider only when the user explicitly triggers that action.

## 9. Session continuity

End non-trivial sessions by updating [SESSION-LOG.md](SESSION-LOG.md) and [SESSION-HANDOVER.md](SESSION-HANDOVER.md) with what changed, what is verified, and what is next. Keep [NEXT-SESSION-PROMPT.md](NEXT-SESSION-PROMPT.md) current so the next session starts with context.

## 10. When something is unclear

Ask one focused question with a recommended default. When working autonomously, choose the smallest reversible option, record it, and flag it for review.
