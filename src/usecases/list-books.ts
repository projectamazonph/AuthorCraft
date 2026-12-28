import type { Book } from '../domain/entities/book';
import type { BookRepository } from '../ports/book-repository';

/**
 * Lists every book project, most recently updated first.
 */
export class ListBooks {
  private readonly books: BookRepository;

  /**
   * Wires the use case to its repository.
   *
   * @param books - Repository that stores books.
   */
  constructor(books: BookRepository) {
    this.books = books;
  }

  /**
   * Loads and orders all books.
   *
   * @returns Books sorted by `updatedAt` descending.
   */
  async execute(): Promise<Book[]> {
    const books = await this.books.list();
    return [...books].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
}
