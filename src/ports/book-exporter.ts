import type { Book } from '../domain/entities/book';

/** Export formats AuthorCraft plans to support. */
export type ExportFormat = 'markdown' | 'docx' | 'epub' | 'pdf';

/**
 * Boundary for turning a book into a downloadable manuscript file.
 */
export interface BookExporter {
  /** Format this exporter produces. */
  readonly format: ExportFormat;

  /** File extension without the dot, for example `md`. */
  readonly extension: string;

  /** MIME type used when copying or downloading the exported file. */
  readonly mimeType: string;

  /**
   * Renders a complete book into the exporter's format.
   *
   * @param book - Book to render.
   * @returns The full file contents as text.
   */
  render(book: Book): string;
}
