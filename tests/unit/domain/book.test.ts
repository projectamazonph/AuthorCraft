import { describe, expect, it } from 'vitest';
import {
  addChapterToBook,
  createBook,
  orderedChapters,
  updateBookDetails,
  updateChapter,
  type Book,
  type Chapter,
} from '../../../src/domain/entities/book';
import { DomainError } from '../../../src/domain/errors';

const t0 = new Date('2026-01-01T00:00:00.000Z');
const t1 = new Date('2026-01-02T00:00:00.000Z');

function makeBook(): Book {
  return createBook({
    id: 'book-1',
    title: '  The Quiet Launch  ',
    author: '  Ryan  ',
    subtitle: '  Ship without noise  ',
    description: '  A field guide.  ',
    now: t0,
  });
}

function withTwoChapters(): { book: Book; first: Chapter; second: Chapter } {
  const first = addChapterToBook(makeBook(), { title: 'Opening', id: 'ch-1', now: t0 });
  const second = addChapterToBook(first.book, { title: 'Middle', id: 'ch-2', now: t0 });
  return { book: second.book, first: first.chapter, second: second.chapter };
}

describe('createBook', () => {
  it('creates a normalized book with empty chapters', () => {
    const book = makeBook();
    expect(book).toEqual({
      id: 'book-1',
      title: 'The Quiet Launch',
      subtitle: 'Ship without noise',
      author: 'Ryan',
      description: 'A field guide.',
      chapters: [],
      createdAt: t0.toISOString(),
      updatedAt: t0.toISOString(),
    });
  });

  it('applies defaults for optional metadata and generates an id', () => {
    const book = createBook({ title: 'Plain title', now: t0 });
    expect(book.subtitle).toBe('');
    expect(book.author).toBe('');
    expect(book.description).toBe('');
    expect(book.id.length).toBeGreaterThan(0);
  });

  it('rejects a blank title', () => {
    expect(() => createBook({ title: '   ' })).toThrowError(DomainError);
    expect(() => createBook({ title: '' })).toThrowError('A book needs a title');
  });
});

describe('updateBookDetails', () => {
  it('patches only supplied fields and bumps updatedAt', () => {
    const book = makeBook();
    const updated = updateBookDetails(book, { title: '  New Title  ', author: 'New Author' }, t1);
    expect(updated.title).toBe('New Title');
    expect(updated.author).toBe('New Author');
    expect(updated.subtitle).toBe(book.subtitle);
    expect(updated.description).toBe(book.description);
    expect(updated.updatedAt).toBe(t1.toISOString());
    expect(book.title).toBe('The Quiet Launch');
  });

  it('keeps existing fields when the patch is empty', () => {
    const book = makeBook();
    const updated = updateBookDetails(book, {}, t1);
    expect(updated.title).toBe(book.title);
    expect(updated.subtitle).toBe(book.subtitle);
  });

  it('rejects a blank title', () => {
    expect(() => updateBookDetails(makeBook(), { title: '  ' }, t1)).toThrowError(
      'A book needs a title',
    );
  });
});

describe('addChapterToBook', () => {
  it('appends chapters with increasing positions', () => {
    const { book, first, second } = withTwoChapters();
    expect(first.position).toBe(0);
    expect(second.position).toBe(1);
    expect(second.bookId).toBe('book-1');
    expect(first.status).toBe('draft');
    expect(first.content).toBe('');
    expect(book.chapters).toHaveLength(2);
  });

  it('trims titles and rejects blank ones', () => {
    const trimmed = addChapterToBook(makeBook(), { title: '  Hello  ', id: 'ch-x', now: t0 });
    expect(trimmed.chapter.title).toBe('Hello');
    expect(() => addChapterToBook(makeBook(), { title: '   ' })).toThrowError(
      'A chapter needs a title',
    );
  });

  it('supports adding after a gap in positions', () => {
    const base = addChapterToBook(makeBook(), { title: 'One', id: 'ch-1', now: t0 }).book;
    const shifted: Book = {
      ...base,
      chapters: base.chapters.map((chapter) => ({ ...chapter, position: 5 })),
    };
    const added = addChapterToBook(shifted, { title: 'Two', id: 'ch-2', now: t0 });
    expect(added.chapter.position).toBe(6);
  });
});

describe('updateChapter', () => {
  it('updates content, title, summary, and status', () => {
    const { book } = withTwoChapters();
    const updated = updateChapter(
      book,
      'ch-1',
      { title: '  New Opening  ', content: 'Hello world', summary: '  Summary  ', status: 'done' },
      t1,
    );
    const chapter = updated.chapters.find((item) => item.id === 'ch-1');
    expect(chapter).toMatchObject({
      title: 'New Opening',
      content: 'Hello world',
      summary: 'Summary',
      status: 'done',
      updatedAt: t1.toISOString(),
    });
    expect(updated.updatedAt).toBe(t1.toISOString());
    expect(book.chapters[0]?.content).toBe('');
  });

  it('keeps existing fields when the patch is empty', () => {
    const { book } = withTwoChapters();
    const updated = updateChapter(book, 'ch-1', {}, t1);
    expect(updated.chapters[0]?.title).toBe('Opening');
  });

  it('throws when the chapter is missing', () => {
    const { book } = withTwoChapters();
    expect(() => updateChapter(book, 'missing', { content: 'x' })).toThrowError(
      'That chapter is no longer in the outline',
    );
  });

  it('throws when the new title is blank', () => {
    const { book } = withTwoChapters();
    expect(() => updateChapter(book, 'ch-1', { title: '  ' })).toThrowError(
      'A chapter needs a title',
    );
  });
});

describe('orderedChapters', () => {
  it('sorts by position and breaks ties by title without mutating the book', () => {
    const { book } = withTwoChapters();
    const shuffled: Book = {
      ...book,
      chapters: [
        { ...book.chapters[1]!, position: 1, title: 'Zeta' },
        { ...book.chapters[0]!, position: 2, title: 'Alpha' },
        { ...book.chapters[0]!, id: 'ch-3', position: 1, title: 'Beta' },
      ],
    };
    const ordered = orderedChapters(shuffled);
    expect(ordered.map((chapter) => chapter.title)).toEqual(['Beta', 'Zeta', 'Alpha']);
    expect(shuffled.chapters[0]?.title).toBe('Zeta');
  });
});
