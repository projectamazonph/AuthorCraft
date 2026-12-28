# Security

Security model, current controls, and requirements for upcoming features in AuthorCraft. Status: v0.1.0, December 2026. This document is the current reference; a root `SECURITY.md`, gitleaks configuration, and Dependabot configuration are committed. Related: [ARCHITECTURE.md](ARCHITECTURE.md), [INTEGRATION_MAP.md](INTEGRATION_MAP.md), [DATA_FLOW.md](DATA_FLOW.md), [CODE_REVIEW.md](CODE_REVIEW.md).

## Current posture (v0.1.0)

AuthorCraft is local-first by construction. The v0.1 app makes no network requests, loads no remote scripts or fonts, has no telemetry, and asks for no accounts. Manuscripts live in the webview's `localStorage` under `authorcraft.library.v1`. The only ways data leaves that store are author-initiated: copying rendered Markdown to the clipboard or downloading a `.md` file.

The AI provider code (`OpenAiCompatibleProvider`, `SuggestChapterDraft`) is present and unit tested but not reachable from the UI. No API key input or storage exists. The assistant pane is a static placeholder.

## Assets

| Asset | Where it lives now | Sensitivity |
| --- | --- | --- |
| Manuscripts (book metadata, chapter text, summaries) | `localStorage`, plain JSON | Private author content, potentially unpublished intellectual property |
| Future provider API keys | Not collected in v0.1; planned OS keychain | High, billable secrets |
| App build and installer | Local build artifacts; signed releases planned | Integrity matters for user trust |
| User settings and provider configuration | Not built; planned SQLite for non-secret fields | Low to medium |

## Trust boundaries

1. Webview content: React app code and bundled assets loaded from the app origin. Any script injection here can read the manuscript and, once v0.2 exists, make requests as the author. The content security policy is the main defense.
2. Webview to Tauri shell: only commands registered in `invoke_handler` are callable, filtered by capabilities. Today the only command is `app_info` and the only capability grants are `core:default` and `opener:default` for the `main` window.
3. Shell to operating system: the opener plugin can hand URLs to the OS. It is registered but no UI calls it in v0.1.
4. Future: webview or Rust shell to external AI providers. Not built. Sending manuscript excerpts over the network is a new trust boundary that requires explicit author action and the controls listed below.

## Built controls

| Control | Implementation |
| --- | --- |
| Strict content security policy | `src-tauri/tauri.conf.json`: `default-src 'self'`; `connect-src` limited to self, IPC endpoints, and local Vite dev server; fonts and images from self or data/assets; no remote script origins |
| Minimal Tauri command surface | Only `app_info` in `src-tauri/src/lib.rs`, returning product name and crate version |
| Narrow capability file | `src-tauri/capabilities/default.json` grants `core:default` and `opener:default` to the `main` window only |
| No network use in the running app | No `fetch` calls on any UI path; the only `fetch` is inside the unwired AI adapter and in tests with injected `fetchImpl` |
| No bundled remote content | Fonts self-hosted through `@fontsource`; Phosphor icons bundled as React components |
| Safe parsing of stored data | `LocalStorageBookRepository` catches invalid JSON and filters malformed entries instead of rendering untrusted shapes |
| Deep copies at the storage boundary | `structuredClone` on read and write so callers cannot mutate stored objects |
| Author-initiated clipboard and download | No background clipboard reads, no automatic file writes |
| Actionable error handling | UI catches use case and clipboard or download failures and shows notices without crashing |
| No telemetry | No analytics, crash reporting, or update pings exist |
| Public client code | No server secrets, embedded keys, or credentials in the repository; the frontend has no backend of its own |
| Release profile hardening | `Cargo.toml` release profile enables LTO, single codegen unit, symbol stripping, and abort on panic |
| Lockfiles | `pnpm-lock.yaml` and Cargo lock data pin dependencies |

## Known limitations and accepted risks

- Manuscripts are stored in plain text in `localStorage`. Anyone with access to the user's OS profile or an unlocked device can read them. There is no encryption at rest.
- `localStorage` data is origin-scoped and can be cleared by webview storage resets. There is no backup or export of the raw library JSON yet.
- The `opener:default` permission is broader than v0.1 needs because no UI opens external links. When external links are added, narrow the opener scope to specific allowed URLs. Keep the permission only if it is needed for upcoming work.
- Error notices show `error.message` from thrown values. Infrastructure messages are written to be author-readable and non-sensitive today. Once network calls exist, raw provider response bodies must not be forwarded into notices.
- There is no application-level authentication or screen lock. Security relies on the OS account.
- The Tauri shell has no updater yet. Users are responsible for installing newer builds until v1.0.
- Dependency vulnerability scanning: Dependabot is configured; a `cargo audit` step is not yet added. Secret scanning runs through gitleaks (see [CICD.md](CICD.md)).

## Requirements for v0.2 AI features (Planned)

Any bring-your-own-key AI work must satisfy these requirements before release. They are not implemented yet.

### API key handling

1. Store keys only in the OS keychain through a Rust command. Never write keys to `localStorage`, SQLite, files, logs, crash output, or error messages.
2. After a key is saved, the webview must not be able to read it back. Commands should expose "save", "check whether set", and "delete"; requests that need the key should either run in Rust or receive a short-lived handle.
3. Never echo keys in UI, test snapshots, or notice messages. Redact `Authorization`, `x-api-key`, and similar headers from any diagnostic output.
4. Tests use fake keys and injected fetch or stubs. Real keys are never placed in tests, fixtures, or CI.
5. Settings UI shows whether a key is set and lets the author replace or remove it without displaying the stored value.
6. Mask key inputs while typing and avoid logging form state.

### Network egress

1. Make network requests only after an explicit author action (for example, clicking "Suggest draft"). No background prefetching or model listing without consent.
2. Send requests only to the provider and base URL the author configured. Validate custom base URLs and disallow non-HTTP schemes.
3. Use HTTPS for hosted providers. Allow `http` only for loopback addresses used by local models such as Ollama. Never send an API key over plain HTTP to a non-loopback host.
4. Update the CSP `connect-src` only for specific provider origins, or proxy requests through Rust so the webview keeps a narrow CSP. Either approach requires a security review and an ADR.
5. Show which provider and model will receive the request. Keep context minimal: the prompt builder currently sends book metadata, outline titles and summaries, the current chapter title, up to the last 6000 characters of chapter text, and the author's instruction. Document this clearly for users.
6. Set request timeouts and support cancellation. Do not retry billable requests automatically without telling the author.
7. Do not log prompt or completion text by default.

### Provider adapter rules

- Return provider errors as short, actionable messages with status codes. Truncate or omit provider response bodies unless verified safe.
- Treat all model output as untrusted text. Insert drafts into the editor only after review; never render model output as HTML.
- Keep streaming parsing bounded and cancel reader tasks on failure.
- Rate or size limits should be reflected in the UI, not silently ignored.

## Requirements for v0.3 and v1.0 (Planned)

- Export: write files only to author-chosen paths through a native save dialog. Normalize and validate filenames; never write outside the chosen location.
- SQLite: database files live in the OS app data directory with permissions scoped to the user. If encryption at rest is added, keys must come from the OS keychain and require a new ADR.
- Auto-update: verify update signatures and serve updates only over HTTPS. Signing keys stay in maintainer-controlled secrets, never in the repository.
- Installers: signed for Windows and macOS in v1.0. Build secrets are injected by the release environment only.

## Repository and supply chain hygiene

- Never commit `.env` files, API keys, tokens, or local tool memory folders `.ijfw/` and `ijfw/`.
- Keep dependencies minimal. Every new runtime dependency in `package.json` or `Cargo.toml` needs a review for maintenance status, license, and bundle impact.
- Use frozen lockfile installs (`pnpm install --frozen-lockfile`) in automation.
- Committed: gitleaks secret scanning configuration, Dependabot for pnpm and Cargo ecosystems, and CI workflows that run the checks (see [CICD.md](CICD.md)).
- Tauri commands must validate arguments and follow the principle of least privilege in capabilities. New plugins require a security review and an ADR.

## Reporting a vulnerability

Do not open a public issue containing exploit details, manuscript data, or keys. Use GitHub's private vulnerability reporting for `projectamazonph/AuthorCraft` if enabled on the repository, or contact the maintainer through the address listed in `package.json`. Include affected version, reproduction steps, and impact. This document does not define a response SLA yet.

## Incident notes for authors

- If a manuscript is lost after clearing browser or webview data, there is no recovery mechanism in v0.1. Use Markdown export to keep backups.
- If a key is ever pasted into a note, manuscript, or issue, revoke it with the provider immediately.
- Because v0.1 makes no network calls, manuscript text cannot leak through AuthorCraft itself. Device-level malware or shared OS accounts remain the primary risk.

## Related documents

- [INTEGRATION_MAP.md](INTEGRATION_MAP.md) for the full boundary inventory.
- [DATA_FLOW.md](DATA_FLOW.md) for what data moves where.
- [DECISIONS.md](DECISIONS.md) ADR-007, ADR-008, and ADR-009 for AI deferral decisions.
- [CODE_REVIEW.md](CODE_REVIEW.md) for security review triggers.
