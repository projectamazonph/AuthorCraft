import type { BookExporter, ExportFormat } from '../ports/book-exporter';
import type { BookRepository } from '../ports/book-repository';
import { UseCaseError } from './errors';

/** Input accepted by the export-book use case. */
export interface ExportBookRequest {
  bookId: string;
  format: ExportFormat;
}

/** A rendered manuscript ready to copy, download, or write to disk. */
export interface ExportResult {
  readonly filename: string;
  readonly mimeType: string;
  readonly content: string;
}

/**
 * Converts a stored book into a single exportable file.
 */
export class ExportBook {
  private readonly books: BookRepository;
  private readonly exporters: ReadonlyMap<ExportFormat, BookExporter>;

  /**
   * Wires the use case to its repository and available exporters.
   *
   * @param books - Repository that stores books.
   * @param exporters - Exporters available in this build.
   */
  constructor(books: BookRepository, exporters: readonly BookExporter[]) {
    this.books = books;
    this.exporters = new Map(exporters.map((exporter) => [exporter.format, exporter]));
  }

  /**
   * Renders a book in the requested format.
   *
   * @param request - Book id and target format.
   * @returns Filename, MIME type, and file contents.
   * @throws {UseCaseError} When the book is missing or the format is unsupported.
   */
  async execute(request: ExportBookRequest): Promise<ExportResult> {
    const exporter = this.exporters.get(request.format);
    if (!exporter) {
      throw new UseCaseError(
        'UNSUPPORTED_EXPORT_FORMAT',
        `AuthorCraft cannot export ${request.format.toUpperCase()} files yet. Choose Markdown for now.`,
      );
    }
    const book = await this.books.get(request.bookId);
    if (!book) {
      throw new UseCaseError(
        'BOOK_NOT_FOUND',
        'That book is no longer in your library. Pick another book or create a new one.',
      );
    }
    return {
      filename: `${slugify(book.title)}.${exporter.extension}`,
      mimeType: exporter.mimeType,
      content: exporter.render(book),
    };
  }
}

/**
 * Turns a book title into a safe lowercase filename stem.
 *
 * @param title - Book title.
 * @returns Lowercase words joined by hyphens, or `untitled-book` when empty.
 */
export function slugify(title: string): string {
  const slug = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'untitled-book';
}
