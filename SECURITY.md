# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 0.1.x | Yes |

## Reporting a vulnerability

Do not open a public issue for security problems. Use GitHub private vulnerability reporting on this repository (Security tab, Report a vulnerability) or email projectamazonph@gmail.com with the subject "AuthorCraft security".

Include the affected version, steps to reproduce, and the impact you expect. You should get an acknowledgement within 72 hours. Please give us time to ship a fix before public disclosure.

## Scope

In scope: the desktop shell in `src-tauri/`, the web UI in `src/`, the token and build scripts, and the repository configuration. Current risk areas are local data handling, future API key storage, the CSP in `src-tauri/tauri.conf.json`, and dependency supply chain.

Out of scope: vulnerabilities in third-party AI providers, and findings that require an already compromised device.

## Our commitments

- API keys stay on the user's device. v0.2 stores them in the operating system keychain, never in the repository or local storage.
- No telemetry is sent anywhere in v0.1. Manuscripts stay on the device.
- Dependencies are checked by Dependabot and `cargo audit` in CI once enabled.
- Secrets are scanned with gitleaks. See [docs/SECURITY.md](docs/SECURITY.md) for the full security model and [.gitleaks.toml](.gitleaks.toml) for rules.
