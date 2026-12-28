import { describe, expect, it } from 'vitest';
import { addChapterToBook, createBook, type Book } from '../../../src/domain/entities/book';
import { MarkdownBookExporter } from '../../../src/infra/exporters/markdown-book-exporter';

const now = () => new Date('2026-01-01T00:00:00.000Z');

describe('MarkdownBookExporter', () => {
  const exporter = new MarkdownBookExporter();

  it('exposes markdown format metadata', () => {
    expect(exporter.format).toBe('markdown');
    expect(exporter.extension).toBe('md');
    expect(exporter.mimeType).toBe('text/markdown;charset=utf-8');
  });

  it('renders front matter, a divider, and ordered chapters', () => {
    const created = createBook({
      title: 'Focus',
      subtitle: 'A short guide',
      author: 'Ada Lovelace',
      description: 'How to finish a book.',
      id: 'b1',
      now: now(),
    });
    const first = addChapterToBook(created, { title: 'Begin', id: 'c1', now: now() });
    const ordered: Book = {
      ...first.book,
      chapters: [
        { ...first.chapter, position: 2, content: '\nSecond body.\n' },
        { ...first.chapter, id: 'c0', title: 'Preface', position: 0, content: 'Opening body.' },
      ],
    };
    const markdown = exporter.render(ordered);
    expect(markdown).toBe(
      [
        '# Focus',
        '',
        '_A short guide_',
        '',
        'By Ada Lovelace',
        '',
        'How to finish a book.',
        '',
        '---',
        '',
        '## Preface',
        '',
        'Opening body.',
        '',
        '## Begin',
        '',
        'Second body.',
        '',
      ].join('\n'),
    );
    expect(markdown.indexOf('## Preface')).toBeLessThan(markdown.indexOf('## Begin'));
  });

  it('omits optional front matter when absent', () => {
    const book = createBook({ title: 'Bare', id: 'b1', now: now() });
    expect(exporter.render(book)).toBe('# Bare\n\n---\n');
  });

  it('skips chapter headings with no body while keeping the heading', () => {
    const created = createBook({ title: 'Empty', id: 'b1', now: now() });
    const book = addChapterToBook(created, { title: 'Shell', id: 'c1', now: now() }).book;
    const markdown = exporter.render(book);
    expect(markdown).toContain('## Shell');
    expect(markdown.endsWith('\n')).toBe(true);
  });
});
