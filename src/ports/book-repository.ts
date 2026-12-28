import type { Book, BookId } from '../domain/entities/book';

/**
 * Persistence boundary for book projects. Implementations live in `src/infra`.
 */
export interface BookRepository {
  /**
   * Lists every stored book, newest activity first.
   *
   * @returns All book projects that can be opened.
   */
  list(): Promise<Book[]>;

  /**
   * Loads one book by id.
   *
   * @param id - Book identifier.
   * @returns The book, or `null` when it does not exist.
   */
  get(id: BookId): Promise<Book | null>;

  /**
   * Creates or replaces a book.
   *
   * @param book - Book to persist.
   * @returns Resolves when the book is durably stored.
   */
  save(book: Book): Promise<void>;

  /**
   * Deletes a book by id. Deleting a missing book succeeds.
   *
   * @param id - Book identifier.
   * @returns Resolves when the book is gone.
   */
  remove(id: BookId): Promise<void>;
}
