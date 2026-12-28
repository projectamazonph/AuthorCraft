import {
  addChapterToBook,
  DEFAULT_CHAPTER_TITLE,
  type Book,
  type Chapter,
} from '../domain/entities/book';
import type { BookRepository } from '../ports/book-repository';
import { UseCaseError } from './errors';

/** Input accepted by the add-chapter use case. */
export interface AddChapterRequest {
  bookId: string;
  title?: string;
}

/** Result of adding a chapter. */
export interface AddChapterResult {
  book: Book;
  chapter: Chapter;
}

/**
 * Adds a new chapter to the end of a book's outline.
 */
export class AddChapter {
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
   * Creates a chapter and saves the updated book.
   *
   * @param request - Book id and optional chapter title.
   * @returns The updated book and the new chapter.
   * @throws {UseCaseError} When the book does not exist.
   */
  async execute(request: AddChapterRequest): Promise<AddChapterResult> {
    const book = await this.books.get(request.bookId);
    if (!book) {
      throw new UseCaseError(
        'BOOK_NOT_FOUND',
        'That book is no longer in your library. Pick another book or create a new one.',
      );
    }
    const title = request.title?.trim() || DEFAULT_CHAPTER_TITLE;
    const result = addChapterToBook(book, { title, now: this.now() });
    await this.books.save(result.book);
    return result;
  }
}
