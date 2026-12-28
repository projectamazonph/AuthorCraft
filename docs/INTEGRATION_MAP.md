# Integration Map

Every external system, runtime API, and toolchain boundary AuthorCraft touches, with its current status. Built means present and exercised in v0.1.0. Present (not wired) means code exists and is tested but no UI path calls it. Planned means designed or scheduled but not in the repository.

Related: [ARCHITECTURE.md](ARCHITECTURE.md), [API_SPECIFICATION.md](API_SPECIFICATION.md), [SECURITY.md](SECURITY.md), [CICD.md](CICD.md).

## Summary table

| Integration | Direction | Status | Boundary | Code or config |
| --- | --- | --- | --- | --- |
| Browser `localStorage` | Read and write | Built | `BookRepository` port via `LocalStorageBookRepository` | `src/infra/repositories/local-storage-book-repository.ts` |
| In-memory fallback store | Read and write | Built | `BookRepository` port via `InMemoryBookRepository` | `src/infra/repositories/in-memory-book-repository.ts`, `src/composition/container.ts` |
| Tauri IPC command `app_info` | Webview to Rust | Built | Tauri command | `src-tauri/src/lib.rs` |
| Tauri opener plugin | Webview to OS | Registered, unused by UI | Tauri plugin | `src-tauri/src/lib.rs`, `src-tauri/capabilities/default.json` |
| Clipboard API | Webview to OS clipboard | Built | `navigator.clipboard.writeText` in `App.tsx` | `src/app/App.tsx` |
| Blob download | Webview to browser download | Built | `Blob`, `URL.createObjectURL`, temporary anchor | `src/app/App.tsx` |
| Design token build | Local build step | Built | Style Dictionary script reading JSON tokens | `scripts/build-tokens.mjs`, `tokens/authorcraft.tokens.json`, `src/styles/tokens.css` |
| Self-hosted fonts | Bundled assets | Built | `@fontsource` CSS entry points imported in `src/main.tsx` | `src/main.tsx`, `package.json` |
| Phosphor icon library | Bundled React components | Built | Direct imports with `weight="light"` | `src/app/App.tsx`, `src/components/EmptyState.tsx` |
| OpenAI-compatible chat completions | Outbound HTTPS | Present, not wired | `AiProvider` port via `OpenAiCompatibleProvider` | `src/infra/ai/openai-compatible-provider.ts` |
| Anthropic, Google, OpenRouter, Ollama providers | Outbound HTTPS or localhost | Planned (v0.2) | `AiProvider` port | Not built; OpenRouter and Ollama can already be reached through the OpenAI-compatible adapter if configured |
| OS keychain for API keys | Native store | Planned (v0.2) | Proposed keychain port and Tauri command | Not built |
| Streaming AI responses | Provider to UI | Planned (v0.2) | Proposed streaming capability | Not built |
| SQLite storage | Local database | Planned (v1.0) | `BookRepository` adapter | Not built |
| DOCX, EPUB, PDF, cover export | Local render and file save | Planned (v0.3) | `BookExporter` adapters plus native save dialog | Not built |
| Native file save dialog | Webview to filesystem | Planned (v0.3) | Tauri dialog or filesystem plugin | Not built |
| Auto-update | Outbound HTTPS | Planned (v1.0) | Tauri updater | Not built |
| CI workflow (GitHub Actions) | Repository automation | Committed | `.github/workflows/ci.yml` | First run on push |
| Secret scanning (gitleaks) | Repository automation | Committed | `.gitleaks.toml`, `.github/workflows/security.yml` | First run on push |
| Dependency updates (Dependabot) | Repository automation | Committed | `.github/dependabot.yml` | First run after enablement |

## Built integrations

### Browser local storage

- Key: `authorcraft.library.v1`. Value: JSON array of `Book` objects.
- Selected automatically when `window.localStorage` is reachable. An explicit `storage` option to `createContainer` overrides detection.
- Exceptions while reading `window.localStorage` on startup cause the container to choose `InMemoryBookRepository`, so the app remains usable for the session without persistence.
- Schema and limits: [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md).

### Tauri command surface

`app_info` takes no arguments and returns `AppInfo { name: "AuthorCraft", version: env!("CARGO_PKG_VERSION") }`. It is registered with `tauri::generate_handler![app_info]`. The `authorcraft_lib` crate also registers `tauri_plugin_opener` and is launched from `src-tauri/src/main.rs`.

The frontend does not currently invoke `app_info`; the command exists for shell metadata and to anchor future commands. Proposed command contracts are listed in [API_SPECIFICATION.md](API_SPECIFICATION.md).

### Opener plugin

`tauri_plugin_opener` is initialized in `lib.rs` and the main window capability grants `opener:default` in `src-tauri/capabilities/default.json` alongside `core:default`. No UI element opens external URLs yet. Planned help, license, or provider-console links should use the opener plugin rather than `window.open`.

### Clipboard and downloads

- Copy markdown writes plain text through `navigator.clipboard.writeText`. Permission denial is caught and explained in a notice.
- Download .md uses a Blob with type `text/markdown;charset=utf-8` and a temporary anchor click. If the environment blocks downloads, the notice directs the author to Copy.
- Both live in `App.tsx` and are not behind ports. That is acceptable for v0.1 webview behavior; a native save dialog in v0.3 should be introduced as a port adapter instead of extending this code path.

### Design tokens and fonts

`pnpm tokens:build` runs `node scripts/build-tokens.mjs`. Style Dictionary registers a custom format `authorcraft/css-tokens` that writes `:root { ... }` variables sorted by name to `src/styles/tokens.css` with a generated file header. The generated file is committed. CI regenerates tokens and checks for drift in the web job.

Fonts are bundled through `@fontsource/space-grotesk` and `@fontsource/jetbrains-mono`. No Google Fonts request is made at runtime, which keeps the app offline-friendly and consistent with the content security policy.

### Icons

`@phosphor-icons/react` is imported directly in components with `weight="light"`. Icons render at sizes such as 14, 16, 18, 24, and 32 pixels and are marked decorative with `aria-hidden` where wrapped by button or empty-state markup.

## Present but not wired

### OpenAI-compatible provider

`OpenAiCompatibleProvider` implements `AiProvider` and is covered by unit tests using an injected `fetchImpl`. `createContainer` builds `SuggestChapterDraft` only when `ContainerOptions.aiProvider` is supplied. The running app passes no provider, so the assistant pane only shows the v0.2 placeholder and no key is collected or stored.

Request path: `POST {baseUrl without trailing slashes}/chat/completions`. Authentication header is sent only when `apiKey` is non-empty. The request contract and error behavior are specified in [API_SPECIFICATION.md](API_SPECIFICATION.md).

## Planned integrations

### AI providers (v0.2)

| Provider | Planned approach | Status |
| --- | --- | --- |
| OpenAI | `OpenAiCompatibleProvider` with OpenAI base URL and key | Adapter built, settings and wiring planned |
| OpenRouter | `OpenAiCompatibleProvider` with OpenRouter base URL and key | Adapter built, settings and wiring planned |
| Ollama or other local OpenAI-compatible servers | `OpenAiCompatibleProvider` without an API key | Adapter built, settings and wiring planned |
| Anthropic | Dedicated adapter translating `AiProvider` messages to the Anthropic Messages API | Planned |
| Google | Dedicated adapter translating `AiProvider` messages to the Gemini API | Planned |

Also planned for v0.2: streaming responses, cancellation, per-provider model selection, request logs that omit secrets, and OS keychain storage for keys. API keys must not be written to `localStorage` or the planned SQLite database.

### OS keychain (v0.2, Planned)

The Rust side is the intended custodian of API keys. The webview should ask commands to save, check, or delete a key by provider id and never receive the full secret back after storage. Candidate crates and exact command names are not selected yet. Any such work requires a security review and updated records in [DECISIONS.md](DECISIONS.md).

### SQLite (v1.0, Planned)

A new `BookRepository` adapter backed by SQLite will replace localStorage. The Planned schema covers books, chapters, schema migrations, and non-secret settings. See [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md).

### Publishing export (v0.3, Planned)

DOCX, EPUB, and PDF adapters implement `BookExporter`. Binary formats need a contract change because `ExportResult.content` is a string. A native save dialog is planned for writing files to disk from the Tauri shell. Covers are planned as a separate asset flow. None of this exists yet; `ExportBook` currently rejects formats without a registered exporter.

### Release and repository automation

- `.github/workflows/ci.yml`: web, rust, and voice jobs. Details in [CICD.md](CICD.md).
- `.gitleaks.toml` and `.github/workflows/security.yml` run secret scanning. `.github/dependabot.yml` opens grouped update pull requests.
- Signed installers and auto-update arrive in v1.0.

## Trust boundaries

| Boundary | What crosses it | Current controls |
| --- | --- | --- |
| Webview to local storage | Entire manuscript library in plain JSON | Same-origin webview storage, no encryption, no sync |
| Webview to OS clipboard | Rendered Markdown, only on author action | User-initiated click; no background clipboard reads |
| Webview to Rust via Tauri IPC | `app_info` arguments and return value | Tauri allowlisted commands; capability file grants only `core:default` and `opener:default` |
| Webview to network | Nothing in v0.1 | Strict CSP `connect-src` is limited to self, IPC, and local dev server origins |
| Rust to OS | Opener plugin, no invocation yet | Opener permission scope defined by Tauri capability |
| Planned: webview to AI provider | Book metadata, outline, chapter excerpt, instruction | Not built; requires explicit author action, keychain-held keys, and updated CSP or Rust-side proxying |

Content security policy source: `src-tauri/tauri.conf.json`. Security analysis: [SECURITY.md](SECURITY.md).

## Related documents

- [API_SPECIFICATION.md](API_SPECIFICATION.md) for exact command, port, and HTTP shapes.
- [CICD.md](CICD.md) for automation jobs.
- [BUILD_SPEC.md](BUILD_SPEC.md) for toolchain commands.
