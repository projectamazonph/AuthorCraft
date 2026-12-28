import { createBook, DEFAULT_BOOK_TITLE, type Book } from '../domain/entities/book';
import type { BookRepository } from '../ports/book-repository';

/** Input accepted by the create-book use case. */
export interface CreateBookRequest {
  title?: string;
  subtitle?: string;
  author?: string;
  description?: string;
}

/**
 * Creates a new book project and stores it.
 */
export class CreateBook {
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
   * Creates and saves a new book.
   *
   * @param request - Optional metadata. A blank title falls back to `Untitled book`.
   * @returns The saved book.
   */
  async execute(request: CreateBookRequest = {}): Promise<Book> {
    const title = request.title?.trim() || DEFAULT_BOOK_TITLE;
    const book = createBook({
      title,
      subtitle: request.subtitle,
      author: request.author,
      description: request.description,
      now: this.now(),
    });
    await this.books.save(book);
    return book;
  }
}
