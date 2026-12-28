import { orderedChapters, type Book } from '../../domain/entities/book';
import type { BookExporter } from '../../ports/book-exporter';

/**
 * Renders a book as clean Markdown: title block, then one `##` heading per
 * chapter in outline order.
 */
export class MarkdownBookExporter implements BookExporter {
  readonly format = 'markdown' as const;
  readonly extension = 'md';
  readonly mimeType = 'text/markdown;charset=utf-8';

  /**
   * Renders the book as Markdown.
   *
   * @param book - Book to render.
   * @returns Markdown manuscript ending with a newline.
   */
  render(book: Book): string {
    const lines: string[] = [`# ${book.title}`, ''];
    if (book.subtitle) lines.push(`_${book.subtitle}_`, '');
    if (book.author) lines.push(`By ${book.author}`, '');
    if (book.description) lines.push(book.description, '');
    lines.push('---', '');
    for (const chapter of orderedChapters(book)) {
      lines.push(`## ${chapter.title}`, '');
      const body = chapter.content.trim();
      if (body) lines.push(body, '');
    }
    return `${lines.join('\n').trimEnd()}\n`;
  }
}
