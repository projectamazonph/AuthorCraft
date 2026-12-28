import type { Book } from '../../domain/entities/book';
import type { BookRepository } from '../../ports/book-repository';

/** Minimal storage surface required by the local repository. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Default localStorage key for the v0.1 library format. */
export const LIBRARY_STORAGE_KEY = 'authorcraft.library.v1';

/**
 * Checks whether a parsed JSON value looks like a stored book.
 *
 * @param value - Unknown parsed value.
 * @returns `true` when the value has the fields the app relies on.
 */
function isBook(value: unknown): value is Book {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.updatedAt === 'string' &&
    Array.isArray(candidate.chapters)
  );
}

/**
 * Stores the book library as JSON inside browser storage (or any compatible
 * key-value store). The webview owns the data on the author's machine, so
 * nothing leaves the device.
 */
export class LocalStorageBookRepository implements BookRepository {
  private readonly storage: StorageLike;
  private readonly key: string;

  /**
   * Creates the repository around a storage implementation.
   *
   * @param storage - Storage implementation such as `window.localStorage`.
   * @param key - Storage key holding the serialized library.
   */
  constructor(storage: StorageLike, key: string = LIBRARY_STORAGE_KEY) {
    this.storage = storage;
    this.key = key;
  }

  /**
   * Reads and validates the stored library.
   *
   * @returns All valid books; missing or unreadable data returns an empty list.
   */
  private readAll(): Book[] {
    const raw = this.storage.getItem(this.key);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(isBook) : [];
    } catch {
      return [];
    }
  }

  /**
   * Serializes the full library back to storage.
   *
   * @param books - Books to persist.
   * @returns Nothing.
   */
  private writeAll(books: readonly Book[]): void {
    this.storage.setItem(this.key, JSON.stringify(books));
  }

  /**
   * Lists stored books.
   *
   * @returns Deep copies of all stored books.
   */
  async list(): Promise<Book[]> {
    return this.readAll().map((book) => structuredClone(book));
  }

  /**
   * Loads one book by id.
   *
   * @param id - Book identifier.
   * @returns A deep copy of the book, or `null`.
   */
  async get(id: string): Promise<Book | null> {
    const book = this.readAll().find((item) => item.id === id);
    return book ? structuredClone(book) : null;
  }

  /**
   * Inserts or replaces a book.
   *
   * @param book - Book to persist.
   * @returns Resolves when written.
   */
  async save(book: Book): Promise<void> {
    const copy = structuredClone(book);
    const remaining = this.readAll().filter((item) => item.id !== book.id);
    this.writeAll([...remaining, copy]);
  }

  /**
   * Removes a book by id.
   *
   * @param id - Book identifier.
   * @returns Resolves when written.
   */
  async remove(id: string): Promise<void> {
    this.writeAll(this.readAll().filter((item) => item.id !== id));
  }
}
