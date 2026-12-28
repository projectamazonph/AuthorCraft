import type { Book } from '../../domain/entities/book';
import type { BookRepository } from '../../ports/book-repository';

/**
 * Volatile in-memory book repository. Used by tests and as a fallback when no
 * browser storage is available.
 */
export class InMemoryBookRepository implements BookRepository {
  private readonly books = new Map<string, Book>();

  /**
   * Lists all stored books as deep copies.
   *
   * @returns Stored books.
   */
  async list(): Promise<Book[]> {
    return [...this.books.values()].map((book) => structuredClone(book));
  }

  /**
   * Loads a book by id.
   *
   * @param id - Book identifier.
   * @returns A deep copy of the book, or `null`.
   */
  async get(id: string): Promise<Book | null> {
    const book = this.books.get(id);
    return book ? structuredClone(book) : null;
  }

  /**
   * Stores a deep copy of a book.
   *
   * @param book - Book to store.
   * @returns Resolves when stored.
   */
  async save(book: Book): Promise<void> {
    this.books.set(book.id, structuredClone(book));
  }

  /**
   * Removes a book by id.
   *
   * @param id - Book identifier.
   * @returns Resolves when removed.
   */
  async remove(id: string): Promise<void> {
    this.books.delete(id);
  }
}
