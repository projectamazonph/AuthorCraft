# Database Schema

Two storage designs are documented here. The first is the current v0.1.0 persistence format in browser `localStorage`. The second is the Planned SQLite schema for v1.0. The SQLite section is a design target only: no SQLite code, dependency, or migration exists in the repository today.

Related: [ARCHITECTURE.md](ARCHITECTURE.md), [DATA_FLOW.md](DATA_FLOW.md), [API_SPECIFICATION.md](API_SPECIFICATION.md).

## Current: localStorage schema v1 (Built)

### Location and format

| Property | Value |
| --- | --- |
| Backing store | `window.localStorage` in the Tauri webview, or any `StorageLike` passed to `LocalStorageBookRepository` |
| Key | `authorcraft.library.v1` (`LIBRARY_STORAGE_KEY`) |
| Value encoding | UTF-8 JSON text |
| Top-level shape | JSON array of `Book` objects |
| Schema version marker | None inside the payload; the key suffix `v1` is the only version marker |
| Adapter | `src/infra/repositories/local-storage-book-repository.ts` |
| Fallback | `InMemoryBookRepository` when storage is unavailable; not persisted |

There is exactly one key for the whole library. Each save reads the full array, removes any entry with the same `book.id`, appends the new book, and writes the full array back. Chapters are nested inside their book; they do not have separate storage entries.

### Book object

| Field | JSON type | Required by reader validation | Notes |
| --- | --- | --- | --- |
| `id` | string | Yes | UUID from `crypto.randomUUID()` or fallback id |
| `title` | string | Yes | Trimmed, non-empty |
| `subtitle` | string | No | Empty string when unset |
| `author` | string | No | Empty string when unset |
| `description` | string | No | Empty string when unset |
| `chapters` | array of Chapter | Yes | May be empty |
| `createdAt` | string (ISO 8601) | No | Set at creation; not changed by updates |
| `updatedAt` | string (ISO 8601) | Yes | Updated on book edits, chapter edits, and chapter additions |

### Chapter object

| Field | JSON type | Required by reader validation | Notes |
| --- | --- | --- | --- |
| `id` | string | No | UUID from `crypto.randomUUID()` or fallback id |
| `bookId` | string | No | Parent book id |
| `title` | string | No | Trimmed, non-empty |
| `content` | string | No | Raw manuscript text, Markdown-friendly plain text |
| `summary` | string | No | Trimmed; reserved for AI outline context, not edited in the v0.1 UI |
| `position` | number | No | Zero-based outline order; appended chapters use max plus one |
| `status` | string | No | `draft`, `revising`, or `done`; new chapters are `draft` and the UI does not edit this yet |
| `updatedAt` | string (ISO 8601) | No | Updated whenever the chapter patch saves |

### Example payload

```json
[
  {
    "id": "6a1f0d0e-3a57-4d0e-9a55-1f5b2c8f7a10",
    "title": "The Quiet Launch",
    "subtitle": "A field guide for first-time authors",
    "author": "Ryan Roland Dabao",
    "description": "",
    "chapters": [
      {
        "id": "9b2c7d61-58c4-4a0f-b8a1-5d0e4a6c9b22",
        "bookId": "6a1f0d0e-3a57-4d0e-9a55-1f5b2c8f7a10",
        "title": "Start before you feel ready",
        "content": "The first draft is a conversation with yourself.",
        "summary": "",
        "position": 0,
        "status": "draft",
        "updatedAt": "2026-12-20T09:15:00.000Z"
      }
    ],
    "createdAt": "2026-12-20T09:00:00.000Z",
    "updatedAt": "2026-12-20T09:15:00.000Z"
  }
]
```

### Read and write behavior

`isBook(value)` accepts an entry when it is a non-null object with string `id`, string `title`, string `updatedAt`, and an array `chapters`. Entries that fail this check are dropped on read. Fields outside that check are trusted once the entry passes.

| Situation | Result |
| --- | --- |
| Key missing | `list()` returns `[]` |
| JSON parse fails | `list()` returns `[]` |
| Top-level JSON is not an array | `list()` returns `[]` |
| Some array entries are malformed | Malformed entries are filtered out; valid entries are kept |
| `get(id)` finds nothing | Returns `null` |
| `save(book)` | Replaces same-id entry or appends; one JSON array written |
| `remove(id)` on missing id | Writes the array unchanged and resolves |
| Returned values | `structuredClone` copies, so callers cannot mutate cached state (there is no cache; each call re-reads) |
| `setItem` throws, for example quota exceeded | Exception propagates to the use case caller; `App.tsx` catches it and shows the error message in a notice |
| `getItem` itself throws | Not caught inside the repository; in the default container path the startup probe in `resolveBookRepository` falls back to memory only if the initial `window.localStorage` access throws |

### Characteristics and limits of v1

- Single writer: the webview tab is the only writer. There is no cross-window or cross-device sync.
- Whole-library rewrite: every keystroke triggers a full JSON stringify and write through the save queue. Fine for small libraries; cost grows with total manuscript size.
- No encryption: manuscripts are plain text in webview storage. See [SECURITY.md](SECURITY.md).
- No backup or export of the raw library JSON.
- No migration code and no version field inside the payload. Any future format change must inspect the key and payload shape and migrate.
- Browser storage quotas apply and vary by platform. The app does not estimate remaining quota.

## Planned: SQLite schema (v1.0, not implemented)

Everything in this section is Planned. It records the target design so v0.2 through v0.4 work does not depend on storage details that SQLite cannot support. Table and column names may change before implementation; changes must update this section and [DECISIONS.md](DECISIONS.md).

### Design goals

1. Persist books and chapters without rewriting the entire library on each edit.
2. Keep the `BookRepository` port unchanged from the use case point of view.
3. Preserve domain invariants in the schema where practical (foreign keys, cascade delete, unique chapter position per book).
4. Store only non-secret settings in SQLite. API keys belong in the OS keychain (Planned v0.2).
5. Support a one-time import from the `authorcraft.library.v1` localStorage payload.

### Proposed tables

```sql
-- Planned design, not implemented.

PRAGMA foreign_keys = ON;

CREATE TABLE books (
  id          TEXT PRIMARY KEY NOT NULL,
  title       TEXT NOT NULL CHECK (length(trim(title)) > 0),
  subtitle    TEXT NOT NULL DEFAULT '',
  author      TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL,             -- ISO 8601 UTC
  updated_at  TEXT NOT NULL              -- ISO 8601 UTC
);

CREATE TABLE chapters (
  id         TEXT PRIMARY KEY NOT NULL,
  book_id    TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  title      TEXT NOT NULL CHECK (length(trim(title)) > 0),
  content    TEXT NOT NULL DEFAULT '',
  summary    TEXT NOT NULL DEFAULT '',
  position   INTEGER NOT NULL CHECK (position >= 0),
  status     TEXT NOT NULL DEFAULT 'draft'
             CHECK (status IN ('draft', 'revising', 'done')),
  updated_at TEXT NOT NULL,              -- ISO 8601 UTC
  UNIQUE (book_id, position)             -- relaxed or deferred during reorder transactions if needed
);

CREATE INDEX idx_chapters_book_position ON chapters (book_id, position);
CREATE INDEX idx_books_updated_at ON books (updated_at DESC);
```

### Proposed supporting tables

```sql
-- Planned design, not implemented.

CREATE TABLE app_settings (
  key   TEXT PRIMARY KEY NOT NULL,       -- for example 'active_provider_id'
  value TEXT NOT NULL                    -- JSON-encoded non-secret value
);

CREATE TABLE ai_provider_settings (
  provider_id  TEXT PRIMARY KEY NOT NULL, -- 'openai', 'anthropic', 'google', 'openrouter', 'ollama'
  label        TEXT NOT NULL,
  base_url     TEXT,
  model        TEXT NOT NULL,
  keychain_ref TEXT,                      -- reference to an OS keychain entry, never the key itself
  updated_at   TEXT NOT NULL
);

CREATE TABLE schema_migrations (
  version    INTEGER PRIMARY KEY NOT NULL,
  applied_at TEXT NOT NULL
);
```

Later milestones (v0.3 export presets, v0.4 book bible notes, characters, and places) will add tables through new migrations rather than altering these definitions in place.

### Planned mapping from port operations

| `BookRepository` method | Planned SQL behavior |
| --- | --- |
| `list()` | Select books ordered by `updated_at DESC`; load chapters grouped by `book_id`, ordered by `position`, `title` |
| `get(id)` | Select one book and its ordered chapters; `null` when absent |
| `save(book)` | Single transaction: upsert book row, upsert chapter rows, delete chapter rows for that book whose ids are no longer present; update `updated_at` |
| `remove(id)` | Delete book row; `ON DELETE CASCADE` removes chapters |

### Planned migration from localStorage v1

1. On first launch with SQLite enabled, check whether the database has any books and whether the `authorcraft.library.v1` key exists.
2. Parse and validate the payload with the same rules as `LocalStorageBookRepository`.
3. Insert books and chapters inside one transaction, preserving ids and timestamps.
4. Record a migration marker in `app_settings` (for example `library_import_v1_completed`).
5. Keep the original localStorage payload read-only for one release cycle as a recovery path; do not delete it automatically.
6. If the payload is corrupt, skip import and report a readable notice. Never partially import.

### Planned decisions still open

- Whether SQLite lives in the Rust process behind Tauri commands or in the webview through a SQL plugin. Rust ownership is preferred for backups and keychain proximity but is not decided.
- Database file location per platform, backup strategy, and WAL mode settings.
- Encryption at rest for manuscripts; if added, key management must not rely on localStorage.
- How `UNIQUE (book_id, position)` interacts with chapter reordering and whether positions are rewritten in a single transaction.

## Related documents

- [DATA_FLOW.md](DATA_FLOW.md) for how data moves during saves and exports.
- [SECURITY.md](SECURITY.md) for data protection status.
- [DECISIONS.md](DECISIONS.md) ADR-001 and ADR-014 for the storage decisions.
