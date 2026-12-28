# CI/CD

Continuous integration and delivery for AuthorCraft. The CI workflows and local scripts exist in the repository. The first hosted run (2026-12-28) passed the Rust, voice, and secret scan jobs and failed the web job on a pnpm version conflict, which was fixed the same day. Release builds are planned for v1.0.

Related: [TESTING.md](TESTING.md), [BUILD_SPEC.md](BUILD_SPEC.md), [SECURITY.md](SECURITY.md), [CODE_REVIEW.md](CODE_REVIEW.md).

## Current state

Built and runnable locally and committed:

- `pnpm check`: `typecheck`, `lint`, `lint:css`, `format:check`, `test`, `build`.
- `pnpm test:coverage`: Vitest with thresholds (lines 85, functions 85, branches 80, statements 85).
- `pnpm test:e2e`: Playwright smoke against the production web build.
- `pnpm tokens:build`: regenerates `src/styles/tokens.css`.
- `node scripts/check-voice.mjs`: scans `src/` and docs for banned phrases and em dashes.
- Rust checks via Cargo in `src-tauri/`: `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test`.
- `.github/workflows/ci.yml`: `web`, `rust`, and `voice` jobs.
- `.github/workflows/security.yml`: gitleaks secret scan on push, pull request, weekly schedule, and manual run.
- `.github/dependabot.yml`: weekly npm and cargo updates in grouped pull requests, monthly GitHub Actions updates.
- `.gitleaks.toml`, `.github/CODEOWNERS`, issue templates, and pull request template.

Not yet built:

- Branch protection rules and required checks. These are repository settings, not files.
- Release or publishing workflows. Signed installers and auto-update are planned for v1.0.

## Workflow: `.github/workflows/ci.yml`

### Triggers and defaults

The workflow runs on `push` to `main`, on every `pull_request`, and on `workflow_dispatch`. A concurrency group per workflow and ref cancels superseded runs. Default permissions are `contents: read`.

### Job 1: `web` (name: Web quality gate)

Purpose: prove the frontend installs reproducibly, follows token, style, and voice rules, passes tests with coverage, builds, and passes the browser smoke test.

| Step | Command |
| --- | --- |
| Checkout | `actions/checkout@v7` |
| Setup pnpm | `pnpm/action-setup@v6`, which reads the `packageManager` field from `package.json` |
| Setup Node | `actions/setup-node@v7`, Node 22, `cache: pnpm` |
| Install | `pnpm install --frozen-lockfile` |
| Token drift check | `pnpm tokens:build && git diff --exit-code -- src/styles/tokens.css` |
| Typecheck | `pnpm typecheck` |
| Lint | `pnpm lint` |
| CSS lint | `pnpm lint:css` |
| Format check | `pnpm format:check` |
| Tests with coverage | `pnpm test:coverage` |
| Build | `pnpm build` |
| Install Playwright Chromium | `pnpm exec playwright install --with-deps chromium` |
| End-to-end smoke test | `pnpm exec playwright test`, which reuses the `dist/` output from the build step |
| Upload report on failure | `actions/upload-artifact@v7` for `playwright-report/` |

Notes:

- The web job does not need a Rust toolchain because Tauri is not invoked; Vite builds the frontend only.
- `pnpm check` is the local equivalent of the first steps. CI runs them separately so failures are attributed clearly.
- `package.json` pins `packageManager` to `pnpm@12.6.0` and requires Node 22 or newer. Do not also set a `version` input on `pnpm/action-setup`; the action fails when both are present.
- The web job sets `timeout-minutes: 25`, so a stuck browser or preview server cannot hold a runner.
- Playwright starts its own `vite preview` process on port 4173. The command is a single node process with no shell chain, so Playwright can stop it when the run ends.

### Job 2: `rust` (name: Rust quality gate)

Purpose: verify the Tauri shell compiles cleanly with no warnings and its unit tests pass.

| Step | Command or action |
| --- | --- |
| Checkout | `actions/checkout@v7` |
| System dependencies | `apt-get install` WebKitGTK 4.1, appindicator, librsvg2, patchelf, libxdo, OpenSSL, and libsoup 3 development packages |
| Toolchain | `dtolnay/rust-toolchain@stable` with `rustfmt` and `clippy` |
| Cache | `Swatinem/rust-cache@v2` with `workspaces: src-tauri -> target` |
| Frontend dist placeholder | `mkdir -p dist` so the Tauri build context resolves its asset directory |
| Format check | `cargo fmt --manifest-path src-tauri/Cargo.toml --check` |
| Clippy | `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings` |
| Tests | `cargo test --manifest-path src-tauri/Cargo.toml` |

Notes:

- `src-tauri/Cargo.toml` uses Rust edition 2021 and any recent stable toolchain supports it.
- Release bundles are not built in this job. Signed installers belong to a future release workflow (v1.0, Planned).

### Job 3: `voice` (name: Voice check)

Purpose: keep documentation, source copy, and UI strings free of banned phrases and em dashes.

| Step | Command |
| --- | --- |
| Checkout | `actions/checkout@v7` |
| Setup Node | `actions/setup-node@v7`, Node 22 |
| Voice check | `node scripts/check-voice.mjs` |

The script uses only Node built-ins. It loads phrases from `tools/eslint-plugin-no-ai-slop/banned-phrases.json` and scans `src/` TypeScript, TSX, CSS, and HTML files, `docs/**/*.md`, and the root Markdown guides. `VOICE_GUIDE.md` is excluded because it quotes forbidden examples. `scripts/check-voice.mjs` checks for U+2014 only; it does not scan for emoji.

## Workflow: `.github/workflows/security.yml`

| Step | Command or action |
| --- | --- |
| Checkout full history | `actions/checkout@v7` with `fetch-depth: 0` |
| Secret scan | `gitleaks/gitleaks-action@v3` with `GITHUB_TOKEN` |

Triggers: push to `main`, pull requests, weekly schedule on Monday at 03:00 UTC, and manual dispatch. A custom rule flags common AI provider key prefixes. The allowlist covers lockfiles only. Keep any allowlist narrow and justified; do not allowlist broad paths such as `docs/`.

## Repository automation

| Automation | File | Purpose | Status |
| --- | --- | --- | --- |
| Secret scanning | `.gitleaks.toml` and `.github/workflows/security.yml` | Block committed API keys and tokens | Running |
| Dependency updates | `.github/dependabot.yml` for npm, cargo in `/src-tauri`, and GitHub Actions | Weekly grouped update pull requests | Committed |
| Ownership | `.github/CODEOWNERS` | Route review requests to the maintainer | Committed |
| Branch protection | Repository settings | Require `web`, `rust`, and `voice` checks and one review before merge | Planned (manual setting) |

## Local to CI mapping

| Check | Local command | CI job |
| --- | --- | --- |
| Frozen install | `pnpm install --frozen-lockfile` | web |
| Token drift | `pnpm tokens:build` then inspect diff | web |
| Typecheck | `pnpm typecheck` | web |
| ESLint | `pnpm lint` | web |
| Stylelint | `pnpm lint:css` | web |
| Prettier | `pnpm format:check` | web |
| Unit and component tests | `pnpm test` | web (via `test:coverage`) |
| Coverage thresholds | `pnpm test:coverage` | web |
| Production web build | `pnpm build` | web |
| E2E smoke | `pnpm test:e2e` (builds first) | web |
| Rust formatting | `cargo fmt --check` in `src-tauri` | rust |
| Rust lints | `cargo clippy -- -D warnings` in `src-tauri` | rust |
| Rust tests | `cargo test` in `src-tauri` | rust |
| Voice scan | `node scripts/check-voice.mjs` | voice |
| Secret scan | gitleaks (local install optional) | security |
| Full frontend gate | `pnpm check` | Equivalent to several web steps |

## Release pipeline (Planned, v1.0)

Not built. The intended shape:

1. Tag a release after `pnpm check`, Rust checks, and the manual release checklist in [TESTING.md](TESTING.md) pass.
2. Build Tauri bundles per platform (Windows, macOS, Linux) in a matrix job.
3. Sign installers using secrets stored in GitHub Actions secrets. Signing keys never appear in logs or artifacts.
4. Publish artifacts and an update manifest consumed by the Tauri updater. Update metadata is signed and served over HTTPS.
5. Maintain a changelog entry for the version.

Until v1.0 there is no release workflow; builds are local using [BUILD_SPEC.md](BUILD_SPEC.md).

## Failure triage

| Failure | Usual cause | Fix |
| --- | --- | --- |
| Token drift | Edited CSS variables or token JSON without regenerating | Run `pnpm tokens:build` and commit `src/styles/tokens.css` |
| `format:check` | Unformatted file | Run `pnpm format` and commit |
| ESLint JSDoc error | Public export missing description, `@param`, or `@returns` | Add TSDoc to the declaration |
| `no-ai-slop` error | Banned phrase or U+2014 in source copy | Reword using the suggested alternative |
| Stylelint error | Hex color, named color, gradient, blur, `backdrop-filter`, or hardcoded font family in CSS | Use a token variable from `src/styles/tokens.css` |
| Coverage threshold | New branches without tests | Add tests; do not lower thresholds without review |
| Clippy `-D warnings` | New lint in Rust code | Fix the warning; do not add blanket allows |
| Voice job failure | Em dash or banned phrase in docs or source | Rewrite with commas, colons, or plain wording |
| Playwright failure in CI | Browser not installed or preview server port busy | Confirm the Chromium install step ran and port 4173 is free |
| Playwright strict mode violation | A locator matches more than one element | Narrow the locator with `exact: true`, a role, or a scoped locator |
| End-to-end step does not finish | Preview server process outliving the run | The job stops at `timeout-minutes: 25`; keep the server command a single node process |
| `pnpm/action-setup` fails with "Multiple versions of pnpm specified" | A `version` input is set while `package.json` has `packageManager` | Remove the `version` input and let the action read `packageManager` |
| Git line endings on Windows | CRLF conversion affecting format or diff checks | `.gitattributes` sets `text=auto eol=lf`; keep Prettier output |

## Related documents

- [BUILD_SPEC.md](BUILD_SPEC.md) for tool versions and commands.
- [TESTING.md](TESTING.md) for the test suite.
- [SECURITY.md](SECURITY.md) for secret handling rules.
- [DECISIONS.md](DECISIONS.md) ADR-015 for the CI job decision.
