import { updateChapter, type Book, type ChapterStatus } from '../domain/entities/book';
import type { BookRepository } from '../ports/book-repository';
import { UseCaseError } from './errors';

/** Input accepted by the save-chapter use case. */
export interface SaveChapterRequest {
  bookId: string;
  chapterId: string;
  title?: string;
  content?: string;
  summary?: string;
  status?: ChapterStatus;
}

/**
 * Updates a chapter's title, content, summary, or status and persists the book.
 */
export class SaveChapter {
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
   * Applies the patch to a chapter and saves the book.
   *
   * @param request - Book id, chapter id, and fields to change.
   * @returns The updated book.
   * @throws {UseCaseError} When the book does not exist.
   */
  async execute(request: SaveChapterRequest): Promise<Book> {
    const book = await this.books.get(request.bookId);
    if (!book) {
      throw new UseCaseError(
        'BOOK_NOT_FOUND',
        'That book is no longer in your library. Pick another book or create a new one.',
      );
    }
    const { bookId, chapterId, ...patch } = request;
    void bookId;
    const updated = updateChapter(book, chapterId, patch, this.now());
    await this.books.save(updated);
    return updated;
  }
}
