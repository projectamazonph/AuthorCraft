import { updateBookDetails, type Book, type BookDetailsPatch } from '../domain/entities/book';
import type { BookRepository } from '../ports/book-repository';
import { UseCaseError } from './errors';

/** Input accepted by the update-book-details use case. */
export interface UpdateBookDetailsRequest extends BookDetailsPatch {
  bookId: string;
}

/**
 * Updates a book's title, subtitle, author, or description.
 */
export class UpdateBookDetails {
  private readonly books: BookRepository;
  private readonly now: () => Date;

  /**
   * Wires the use case to its repository and clock.
   *
   * @param books - Repository that stores books.
   * @param now - Clock returning the current time.
   */
  constructor(books: BookRepository, now: () => Date = () => new Date()) {
    this.books = books;
    this.now = now;
  }

  /**
   * Applies metadata changes and saves the book.
   *
   * @param request - Book id plus fields to change.
   * @returns The updated book.
   * @throws {UseCaseError} When the book does not exist.
   */
  async execute(request: UpdateBookDetailsRequest): Promise<Book> {
    const book = await this.books.get(request.bookId);
    if (!book) {
      throw new UseCaseError(
        'BOOK_NOT_FOUND',
        'That book is no longer in your library. Pick another book or create a new one.',
      );
    }
    const { bookId, ...patch } = request;
    void bookId;
    const updated = updateBookDetails(book, patch, this.now());
    await this.books.save(updated);
    return updated;
  }
}
