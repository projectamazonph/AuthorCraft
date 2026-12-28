# Build Specification

How AuthorCraft v0.1.0 is built, run, and verified on a developer machine. Status: December 2026. Related: [CICD.md](CICD.md), [TESTING.md](TESTING.md), [ARCHITECTURE.md](ARCHITECTURE.md), [DECISIONS.md](DECISIONS.md).

## Product metadata

| Field | Value |
| --- | --- |
| Product name | AuthorCraft |
| Version | 0.1.0 |
| Identifier | `com.authorcraft.app` |
| License | MIT |
| Repository | `https://github.com/projectamazonph/AuthorCraft` |
| Package manager | pnpm (lockfile at `pnpm-lock.yaml`; README asks for pnpm 10+) |
| Node requirement | Node 22+ per README |
| Rust crate | `authorcraft` (library `authorcraft_lib`), edition 2024 |

## Prerequisites

| Tool | Version | Notes |
| --- | --- | --- |
| Node.js | 22 or newer | Required by Vite 8 and tooling |
| pnpm | 10 or newer | Do not mix npm or yarn lockfiles |
| Rust | Stable toolchain supporting edition 2024 | Installed through rustup; includes `cargo`, `rustfmt`, `clippy` |
| Tauri 2 system dependencies | Platform specific | Windows: WebView2 runtime and MSVC Build Tools with the Windows SDK. macOS: Xcode Command Line Tools. Linux: WebKitGTK and the Tauri 2 prerequisites for your distribution |
| Chromium for Playwright | Installed via `pnpm exec playwright install chromium` | Only needed for `pnpm test:e2e` |

The frontend alone (`pnpm dev`, `pnpm test`, `pnpm build`) runs without Rust. `pnpm tauri dev` and `pnpm tauri build` need the Rust toolchain and platform dependencies.

## Install and run

```bash
pnpm install --frozen-lockfile   # reproducible install from the lockfile
pnpm dev                         # Vite dev server at http://localhost:1420
pnpm tauri dev                   # desktop window with Vite dev server
pnpm tauri build                 # production desktop bundles
```

`pnpm tauri dev` runs `pnpm dev` through the Tauri `beforeDevCommand` and loads `http://localhost:1420`. Vite uses `strictPort: true` on port 1420, so a busy port fails instead of silently moving.

## Scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `pnpm dev` | `vite` | Web UI dev server on port 1420 |
| `pnpm build` | `tsc --noEmit && vite build` | Typecheck then build the frontend into `dist/` |
| `pnpm preview` | `vite preview` | Serve the built frontend locally |
| `pnpm tauri` | `tauri` | Tauri CLI passthrough (`pnpm tauri dev`, `pnpm tauri build`) |
| `pnpm typecheck` | `tsc --noEmit` | Strict TypeScript check over `src`, `tests`, and config files |
| `pnpm lint` | `eslint .` | TypeScript, React hooks, JSDoc, and no-ai-slop rules |
| `pnpm lint:css` | `stylelint "src/**/*.css"` | Token, color, and font-family rules |
| `pnpm format` | `prettier --write .` | Format repository files |
| `pnpm format:check` | `prettier --check .` | Verify formatting without writing |
| `pnpm tokens:build` | `node scripts/build-tokens.mjs` | Regenerate `src/styles/tokens.css` from token JSON |
| `pnpm test` | `vitest run` | Unit and component tests |
| `pnpm test:watch` | `vitest` | Watch mode |
| `pnpm test:coverage` | `vitest run --coverage` | Tests with V8 coverage thresholds |
| `pnpm test:e2e` | `pnpm build && playwright test` | Builds, then runs the Playwright smoke test against `dist/` |
| `pnpm check` | typecheck, lint, lint:css, format:check, test, build | Full local frontend gate |

Rust checks run inside `src-tauri/`:

```bash
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```

## Frontend build configuration

### TypeScript (`tsconfig.json`)

Strict mode is on, with `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, and `noUncheckedIndexedAccess`. Target is ES2022, module resolution is `bundler`, JSX is `react-jsx`, and `types` includes `node`. `skipLibCheck` is enabled. Included paths: `src`, `tests`, `vite.config.ts`, `playwright.config.ts`.

### Vite (`vite.config.ts`)

- React plugin through `@vitejs/plugin-react`.
- Dev server port 1420 with `strictPort`. `host` comes from `TAURI_DEV_HOST` when set. HMR uses port 1421 on that host during remote device development.
- Watcher ignores `src-tauri/**` in dev.
- Vitest config shares the file: jsdom environment, setup file `tests/setup.ts`, include patterns for unit and component tests, `css: false`, V8 coverage with thresholds 85 lines, 85 functions, 80 branches, 85 statements over `src/domain`, `src/ports`, `src/usecases`, and `src/infra`.

### Styles and tokens

`tokens/authorcraft.tokens.json` feeds `scripts/build-tokens.mjs` (Style Dictionary v5). The script registers the `authorcraft/css-tokens` format and writes `src/styles/tokens.css` with kebab-case variable names sorted by name. The generated file is committed. Never edit it by hand. `src/styles/global.css` imports the tokens, and `src/app/App.css` consumes the variables.

Stylelint ignores the generated `tokens.css`, `dist/**`, `coverage/**`, and `src-tauri/**`. It rejects hex colors, named colors, `rgb`/`rgba`/`hsl`/`hsla`/`oklch`/`lab`, gradients, `blur`, `backdrop-filter`, and any `font-family` that does not start with `var(--font-family-`.

## Tauri build configuration

`src-tauri/tauri.conf.json`:

- `beforeBuildCommand`: `pnpm build`. `frontendDist`: `../dist`.
- `beforeDevCommand`: `pnpm dev`. `devUrl`: `http://localhost:1420`.
- Window `main`, title `AuthorCraft`, 1280x800, minimum 960x640, centered.
- Content security policy: `default-src 'self'`; `img-src 'self' asset: http://asset.localhost data:`; `style-src 'self' 'unsafe-inline'`; `font-src 'self' data:`; `connect-src 'self' ipc: http://ipc.localhost http://localhost:1420 ws://localhost:1420 ws://localhost:1421`.
- Bundle targets `all`, category `Productivity`, with platform icons listed in the config.

`src-tauri/Cargo.toml` release profile: `codegen-units = 1`, `lto = true`, `opt-level = 3`, `panic = "abort"`, `strip = true`. The crate-type for `authorcraft_lib` is `staticlib`, `cdylib`, and `rlib`. `src-tauri/src/main.rs` sets `windows_subsystem = "windows"` in release builds so no console window appears on Windows.

Capabilities: `src-tauri/capabilities/default.json` applies to window `main` with `core:default` and `opener:default`.

## Build outputs

| Output | Location | Tracked in git |
| --- | --- | --- |
| Frontend bundle | `dist/` | No |
| Rust build artifacts | `src-tauri/target/` | No |
| Coverage report | `coverage/` | No |
| Playwright report and traces | `playwright-report/`, `test-results/` | No |
| Vite dependency cache | `node_modules/.vite/` | No |
| Generated tokens stylesheet | `src/styles/tokens.css` | Yes, committed |

## Reproducibility rules

- Install with `pnpm install --frozen-lockfile` in automation. Commit `pnpm-lock.yaml` changes with any dependency change.
- Keep `Cargo.lock` committed for the Tauri crate.
- Do not commit generated output, `.env` files, keys, `.ijfw/`, or `ijfw/`.
- Run `pnpm tokens:build` after any edit to `tokens/authorcraft.tokens.json` and include the regenerated CSS in the same change.
- Use Prettier (`pnpm format`) before committing. Line endings should stay consistent across Windows and Unix checkouts.

## What builds today versus planned

Built: frontend web build, Tauri debug and production bundles on the developer's machine, token generation, test suites.

Planned or absent:

- Signed Windows and macOS installers and notarization (v1.0).
- Auto-update artifacts and manifests (v1.0).
- Release workflow in CI.
- Any Tauri command beyond `app_info`.

Built since bootstrap: the voice check script `scripts/check-voice.mjs`, the CI workflows in `.github/workflows/`, gitleaks config, and Dependabot config.

## Troubleshooting

| Symptom | Likely cause | Action |
| --- | --- | --- |
| `pnpm dev` exits because port 1420 is in use | `strictPort` is enabled | Stop the process using 1420 |
| `pnpm tauri dev` opens but page is blank | Dev server not running or wrong origin | Ensure `pnpm dev` starts cleanly on 1420; check CSP `connect-src` includes the dev origins |
| `cargo` fails on Windows about link.exe | MSVC Build Tools missing | Install Visual Studio Build Tools with the C++ workload and Windows SDK |
| Linux build fails in Rust | Missing WebKitGTK or Tauri system libraries | Install the Tauri 2 prerequisites for your distribution |
| `pnpm test:e2e` cannot find browser | Playwright browsers not installed | Run `pnpm exec playwright install chromium` |
| E2E fails locally on stale output | Existing preview server reused on port 4173 | Stop the old preview server or let Playwright manage it when not in CI |
| `lint:css` fails on a new color | Raw color value in component CSS | Add or reuse a token in `tokens/authorcraft.tokens.json`, run `pnpm tokens:build`, reference the variable |
| Token drift fails in the CI web job | Token JSON changed without regenerating | Run `pnpm tokens:build` and commit the result |

## Related documents

- [CICD.md](CICD.md) for the pipeline that runs these commands.
- [TESTING.md](TESTING.md) for test commands and coverage.
- [ARCHITECTURE.md](ARCHITECTURE.md) for directory responsibilities.
