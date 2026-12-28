# Error Log

Record of resolved failures and a template for new entries. Status: v0.1.0, December 2026. The resolved entries below were reconstructed at documentation bootstrap (2026-12-28) from the current implementation and its tests; earlier discovery dates were not logged. Treat the resolutions as accurate descriptions of what the code does now, not as a dated incident history.

Related: [TESTING.md](TESTING.md), [DATA_FLOW.md](DATA_FLOW.md), [SECURITY.md](SECURITY.md), [BUILD_LOG.md](BUILD_LOG.md).

## How to use this log

Add an entry when a defect, regression, or tooling failure is fixed and the cause is understood. One entry per issue. Keep entries short and factual. Link the test or code path that proves the fix. If the issue is still open, use status Open and leave Resolution and Verification to be filled when fixed.

## Entry template

```markdown
### ERR-000: Short title

- Date: YYYY-MM-DD
- Status: Open | Resolved | Won't fix
- Area: domain | ports | usecases | infra | composition | ui | rust | tooling | ci | docs
- Version: x.y.z

**Symptom:** What the author or developer saw. Include exact error text or test name.

**Root cause:** The specific condition in code or configuration that caused it.

**Resolution:** What changed, with file and symbol names. For won't-fix, state why.

**Verification:** Test name, manual check, or command that proves the fix.

**Prevention:** Lint rule, contract test, or checklist item that keeps it from returning.
```

## Resolved issues summary

| ID | Area | Symptom | Resolution |
| --- | --- | --- | --- |
| ERR-001 | composition | App failed to start when browser storage was unavailable | Fall back to in-memory repository |
| ERR-002 | infra | Corrupt library JSON broke library loading | Tolerate unreadable data and filter malformed entries |
| ERR-003 | ui | Rapid edits risked persisting out of order | Serialize saves through a promise queue |
| ERR-004 | ui | A late save could mark the wrong chapter as saved | Guard status updates with the active chapter ref |
| ERR-005 | ui | Clearing a title and leaving the field could overwrite it | Restore saved titles on blank commit, validate in domain |
| ERR-006 | infra | Base URL with trailing slashes produced malformed endpoint paths | Normalize base URL in the adapter constructor |
| ERR-007 | infra | Blank provider completions were accepted silently | Raise a readable error for empty content |
| ERR-008 | ui | Blocked clipboard or download left the author without guidance | Catch failures and show recovery notices |
| ERR-009 | tooling | Component tests leaked rendered DOM between cases | Run Testing Library cleanup after each test |
| ERR-010 | ci | Web job failed at pnpm setup with "Multiple versions of pnpm specified" | Removed the `version` input so the action reads `packageManager` |
| ERR-011 | ci | E2E smoke test failed on an ambiguous Close button and the CI step never finished | Scoped the locator with `exact: true`, and bounded the Playwright server and timeouts |
| ERR-012 | ci | Dependabot branches failed at pnpm setup, then two conflicted after merges | Updated each branch onto main, merged three, applied the last two bumps on main and closed their pull requests |

## Resolved entries

### ERR-001: Startup failed when browser storage was unavailable

- Date: December 2026 (reconstructed)
- Status: Resolved
- Area: composition
- Version: 0.1.0

**Symptom:** Creating the default container needed `window.localStorage`. In environments where accessing it throws (for example restricted webviews or privacy modes), the app could not build its services.

**Root cause:** Constructing `LocalStorageBookRepository` unconditionally in the composition root.

**Resolution:** `resolveBookRepository` in `src/composition/container.ts` wraps access to `window.localStorage` in a try/catch and returns `InMemoryBookRepository` when storage is absent or throws. Passing `storage: null` explicitly also selects memory.

**Verification:** `tests/unit/composition/container.test.ts` covers explicit storage, `null` storage, and auto-detected `window.localStorage`. Manual check: the app remains usable, without persistence, when storage is blocked.

**Prevention:** All persistence goes through the `BookRepository` port, which always has a memory adapter available.

### ERR-002: Corrupt or malformed library data broke loading

- Date: December 2026 (reconstructed)
- Status: Resolved
- Area: infra
- Version: 0.1.0

**Symptom:** Invalid JSON or partially shaped entries under `authorcraft.library.v1` could crash library loading or pass objects missing required fields into React state.

**Root cause:** Trusting raw `localStorage` content without parse protection or shape checks.

**Resolution:** `LocalStorageBookRepository.readAll` catches `JSON.parse` failures, returns `[]` for non-array payloads, and keeps only entries passing `isBook` (string `id`, `title`, `updatedAt` and an array `chapters`).

**Verification:** Repository tests in `tests/unit/infra/repositories.test.ts` cover missing and corrupt data returning an empty list while valid entries remain usable.

**Prevention:** Keep reader validation in the adapter and add fields to `isBook` when the domain starts relying on them.

### ERR-003: Rapid edits could persist out of order

- Date: December 2026 (reconstructed)
- Status: Resolved
- Area: ui
- Version: 0.1.0

**Symptom:** Typing quickly fired overlapping `SaveChapter` calls. Because each save loads, patches, and writes the whole book, an older slow write resolving last could overwrite newer text.

**Root cause:** Independent asynchronous save calls without ordering.

**Resolution:** `App.tsx` chains every save on a ref-held promise (`saveQueue.current = saveQueue.current.then(...)`), so saves run in edit order and each builds on the result of the previous one.

**Verification:** Component test "creates a book, adds a chapter, writes, and keeps the draft after a remount" exercises repeated edits and reads the persisted result. The queue is visible in `persistChapter`.

**Prevention:** Any future autosave path must go through `persistChapter` or an equivalent single queue.

### ERR-004: A late save could mark a newly opened chapter as saved

- Date: December 2026 (reconstructed)
- Status: Resolved
- Area: ui
- Version: 0.1.0

**Symptom:** Saving chapter A, then switching to chapter B before the save resolved, could set the status bar to "Saved to this device" for chapter B even though B had no pending save.

**Root cause:** The save completion callback compared against stale closure state or no chapter identity at all.

**Resolution:** `activeChapterRef` tracks the open chapter id and is updated in `openChapter`. After a save resolves, the indicator switches to saved only when `activeChapterRef.current === chapterId`. `openChapter` also resets the indicator to idle.

**Verification:** Code path in `App.tsx` `persistChapter` and `openChapter`; chapter switching behavior is exercised by the component test that seeds books and switches between chapters.

**Prevention:** Keep chapter identity checks in refs when asynchronous callbacks depend on the currently open chapter.

### ERR-005: Blank titles could overwrite the saved book or chapter title

- Date: December 2026 (reconstructed)
- Status: Resolved
- Area: ui
- Version: 0.1.0

**Symptom:** Clearing the inline book title or chapter title and leaving the field would have saved an empty title or left the display out of sync with stored data.

**Root cause:** Input drafts were committed without checking for blank values before calling use cases.

**Resolution:** `handleBookTitleCommit` restores `activeBook.title` when the trimmed draft is empty and skips the call when unchanged. The domain also rejects blank titles with `BOOK_TITLE_REQUIRED` and `CHAPTER_TITLE_REQUIRED`. The chapter title input restores the saved title on blur when blank, and blank chapter titles are never sent in save patches.

**Verification:** Component test "restores the previous book title and chapter title when left blank" and domain tests for blank title rejection.

**Prevention:** Validate in the domain and keep the UI restore behavior covered by component tests.

### ERR-006: Trailing slashes in the provider base URL produced malformed paths

- Date: December 2026 (reconstructed)
- Status: Resolved
- Area: infra
- Version: 0.1.0

**Symptom:** A configured base URL such as `https://api.openai.com/v1/` combined with `/chat/completions` would request a path with a double slash.

**Root cause:** Direct string concatenation of the configured base URL and endpoint path.

**Resolution:** `OpenAiCompatibleProvider` strips trailing slashes in its constructor with `config.baseUrl.replace(/\/+$/, '')` before appending `/chat/completions`.

**Verification:** `tests/unit/infra/openai-compatible-provider.test.ts` asserts the exact request URL, method, headers, and body with an injected `fetchImpl`.

**Prevention:** Normalize configuration values once at construction; test exact outbound request shapes in adapter tests.

### ERR-007: Empty provider responses were accepted silently

- Date: December 2026 (reconstructed)
- Status: Resolved
- Area: infra
- Version: 0.1.0

**Symptom:** A provider response with no `choices[0].message.content` or only whitespace could surface as an empty draft with no explanation.

**Root cause:** Reading nested response fields without checking the resulting text.

**Resolution:** After trimming `choices[0].message.content`, the adapter throws `Error('The AI provider returned an empty response. Try again or switch to another model.')`. Non-2xx responses throw a message that includes the HTTP status and points to provider settings.

**Verification:** Provider tests cover the HTTP rejection message and the empty-content error.

**Prevention:** Normalize and validate at adapter boundaries; return either complete data or a readable error.

### ERR-008: Blocked clipboard or download left no recovery path

- Date: December 2026 (reconstructed)
- Status: Resolved
- Area: ui
- Version: 0.1.0

**Symptom:** When webview clipboard permission was denied or the environment blocked Blob downloads, clicking Copy or Download failed without telling the author what to do.

**Root cause:** Unhandled promise rejections or unguarded Blob and anchor operations.

**Resolution:** `handleCopy` catches clipboard failure and shows "Clipboard access is blocked. Select the text and copy it manually." `handleDownload` wraps Blob creation and anchor clicks in try/catch and shows a notice suggesting Copy when downloads are unavailable.

**Verification:** Component tests cover clipboard failure notices, Escape closing the export dialog, and the download-unavailable recovery notice.

**Prevention:** Every author-triggered browser API call in the UI should have a catch path with a next step.

### ERR-009: Rendered DOM leaked between component tests

- Date: December 2026 (reconstructed)
- Status: Resolved
- Area: tooling
- Version: 0.1.0

**Symptom:** Multiple renders in the component suite could leave previous trees mounted in jsdom, causing duplicate matches or cross-test interference.

**Root cause:** Testing Library does not auto-cleanup when Vitest globals are not enabled in the way it expects.

**Resolution:** `tests/setup.ts` imports `@testing-library/jest-dom/vitest`, calls `cleanup()` in a global `afterEach`, and is registered as the Vitest setup file in `vite.config.ts`.

**Verification:** Component suite runs with isolated tests under `pnpm test`.

**Prevention:** Keep global test cleanup in `tests/setup.ts`; avoid enabling Vitest globals without rechecking cleanup behavior.

### ERR-010: CI failed at pnpm setup with a duplicate version

- Date: 2026-12-28
- Status: Resolved
- Area: ci
- Version: 0.1.0

**Symptom:** The first hosted CI run failed in the web job at `pnpm/action-setup` with "Multiple versions of pnpm specified". The Rust, voice, and secret scan jobs passed.

**Root cause:** `.github/workflows/ci.yml` set a `version` input on `pnpm/action-setup` while `package.json` also pins `packageManager` to `pnpm@12.6.0`.

**Resolution:** Removed the `version` input so the action reads `packageManager`, and bumped `actions/checkout`, `actions/setup-node`, `actions/upload-artifact`, and `pnpm/action-setup` to current majors.

**Verification:** The Security workflow passed on the fix commit, and the web job then ran every step through the build and unit tests.

**Prevention:** Pin pnpm in `package.json` only. The triage table in [CICD.md](CICD.md) lists this failure.

### ERR-011: E2E smoke test failed on an ambiguous button and stalled in CI

- Date: 2026-12-28
- Status: Resolved
- Area: ci
- Version: 0.1.0

**Symptom:** `tests/e2e/smoke.spec.ts` failed with a Playwright strict mode violation: `getByRole('button', { name: 'Close' })` inside the export dialog matched both "Close export" and "Close". On the hosted runner the same step then stayed in progress for more than 15 minutes and had to be cancelled.

**Root cause:** Two causes. The dialog has an icon button labeled "Close export" and a text button labeled "Close", and the locator was not exact. The Playwright web server command chained `pnpm build && pnpm preview` through a shell, which leaves a process tree for Playwright to stop.

**Resolution:** The locator is now `getByRole('button', { name: 'Close', exact: true })`. `playwright.config.ts` starts a single node process (`node node_modules/vite/bin/vite.js preview --port 4173 --strictPort`) and sets `timeout: 30_000`, `globalTimeout: 10 * 60_000`, and `expect.timeout: 10_000`. `pnpm test:e2e` builds before running Playwright, CI runs `pnpm exec playwright test` after its own build step, and the web job sets `timeout-minutes: 25`.

**Verification:** `CI=true pnpm exec playwright test` passes locally (1 test), the process exits cleanly, and port 4173 is free afterwards.

**Prevention:** Scope dialog locators with `exact: true`. Keep bounded timeouts in `playwright.config.ts` and a job timeout in the workflow.

### ERR-012: Dependabot branches failed at pnpm setup and later conflicted

- Date: 2026-12-28
- Status: Resolved
- Area: ci
- Version: 0.1.0

**Symptom:** The web quality gate failed on all five npm pull requests that Dependabot opened after the bootstrap. The failing step was `Run pnpm/action-setup@v4` with the same "Multiple versions of pnpm specified" message as ERR-010. After three pull requests merged, the remaining two reported "Pull Request has merge conflicts".

**Root cause:** Each Dependabot branch was created before commit `9d78c7e`, so it still contained the workflow with the `version` input and the older action versions. The later conflicts came from `pnpm-lock.yaml` and `package.json` moving on `main` while those branches held the older dependency set.

**Resolution:** `gh pr update-branch` merged `main` into each branch, which brought the fixed workflow, and all five branches passed. Merged #21, #22, and #24. Applied the two remaining bumps on `main` (`eslint-plugin-react-refresh` 0.5.8 and `@fontsource/space-grotesk` 6.0.0) and closed #20 and #23 with a note.

**Verification:** Hosted runs `52384817915`, `52384826754`, `52384830942`, `52384838208`, and `52384844927` passed on the updated branches. `pnpm check` passed on `main` after the last two bumps.

**Prevention:** When a workflow fix lands on `main`, update open pull request branches before judging their failures. Close a dependency pull request when the same version lands on `main`.

## Known limitations (tracked, not defects)

These are deliberate v0.1 scope decisions or accepted gaps. They are listed so they are not filed repeatedly as bugs.

| Limitation | Reason | Tracking |
| --- | --- | --- |
| No delete controls for books or chapters | UI patterns deferred; repository `remove` exists | ADR-013, planned with workspace polish |
| No chapter reordering in UI | Domain stores `position`; UI appends only | Planned |
| No reading time shown in status bar | Domain function exists and is tested; display not added | Planned UI improvement |
| No import of existing library JSON | Not designed yet | Planned v1.0 with SQLite migration |
| `opener:default` permission granted but unused | Plugin registered for future links | Narrow scope when links are added |
| No unload guard for pending saves | Queue drains quickly; localStorage writes are synchronous inside async wrappers | Revisit with SQLite or slower storage |
| No storage quota recovery flow | Write exceptions surface as notices only | Revisit with SQLite migration |
| Docs voice rules not enforced by a script | Resolved: `scripts/check-voice.mjs` runs locally and in CI | [CICD.md](CICD.md) |

## Open issues

None recorded at bootstrap (2026-12-28).

## Related documents

- [BUILD_LOG.md](BUILD_LOG.md) for dated build and verification entries.
- [TESTING.md](TESTING.md) for how to reproduce failures locally.
- [DATA_FLOW.md](DATA_FLOW.md) for the save queue and error notices.
