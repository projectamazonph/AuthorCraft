import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addChapterToBook,
  createBook,
  DEFAULT_BOOK_TITLE,
  DEFAULT_CHAPTER_TITLE,
} from '../../../src/domain/entities/book';
import { DomainError } from '../../../src/domain/errors';
import { MarkdownBookExporter } from '../../../src/infra/exporters/markdown-book-exporter';
import { InMemoryBookRepository } from '../../../src/infra/repositories/in-memory-book-repository';
import type { AiCompletionRequest, AiProvider } from '../../../src/ports/ai-provider';
import { AddChapter } from '../../../src/usecases/add-chapter';
import { CreateBook } from '../../../src/usecases/create-book';
import { ExportBook, slugify } from '../../../src/usecases/export-book';
import { ListBooks } from '../../../src/usecases/list-books';
import { SaveChapter } from '../../../src/usecases/save-chapter';
import {
  buildChapterPrompt,
  SuggestChapterDraft,
} from '../../../src/usecases/suggest-chapter-draft';
import { UpdateBookDetails } from '../../../src/usecases/update-book-details';

const fixedNow = () => new Date('2026-02-01T10:00:00.000Z');

describe('CreateBook', () => {
  it('falls back to the default title when none is supplied', async () => {
    const repo = new InMemoryBookRepository();
    const book = await new CreateBook(repo, fixedNow).execute();
    expect(book.title).toBe(DEFAULT_BOOK_TITLE);
    expect(book.createdAt).toBe('2026-02-01T10:00:00.000Z');
    expect(await repo.get(book.id)).toEqual(book);
  });

  it('trims supplied metadata and stores it', async () => {
    const repo = new InMemoryBookRepository();
    const book = await new CreateBook(repo, fixedNow).execute({
      title: '  Focus  ',
      subtitle: '  Deep work  ',
      author: '  Ada  ',
      description: '  A guide.  ',
    });
    expect(book).toMatchObject({
      title: 'Focus',
      subtitle: 'Deep work',
      author: 'Ada',
      description: 'A guide.',
    });
  });
});

describe('ListBooks', () => {
  it('orders books by updatedAt descending', async () => {
    const repo = new InMemoryBookRepository();
    await repo.save(
      createBook({ id: 'older', title: 'Older', now: new Date('2026-01-01T00:00:00.000Z') }),
    );
    await repo.save(
      createBook({ id: 'newer', title: 'Newer', now: new Date('2026-03-01T00:00:00.000Z') }),
    );
    await repo.save(
      createBook({ id: 'middle', title: 'Middle', now: new Date('2026-02-01T00:00:00.000Z') }),
    );
    const books = await new ListBooks(repo).execute();
    expect(books.map((book) => book.id)).toEqual(['newer', 'middle', 'older']);
  });
});

describe('AddChapter', () => {
  it('adds a chapter with the default title', async () => {
    const repo = new InMemoryBookRepository();
    const book = await new CreateBook(repo, fixedNow).execute({ title: 'Book' });
    const result = await new AddChapter(repo, fixedNow).execute({ bookId: book.id });
    expect(result.chapter.title).toBe(DEFAULT_CHAPTER_TITLE);
    expect(result.book.chapters).toHaveLength(1);
    expect((await repo.get(book.id))?.chapters).toHaveLength(1);
  });

  it('adds a chapter with a custom title', async () => {
    const repo = new InMemoryBookRepository();
    const book = await new CreateBook(repo, fixedNow).execute({ title: 'Book' });
    const result = await new AddChapter(repo, fixedNow).execute({
      bookId: book.id,
      title: '  Introduction  ',
    });
    expect(result.chapter.title).toBe('Introduction');
  });

  it('throws when the book is missing', async () => {
    const repo = new InMemoryBookRepository();
    await expect(new AddChapter(repo, fixedNow).execute({ bookId: 'nope' })).rejects.toMatchObject({
      code: 'BOOK_NOT_FOUND',
    });
  });
});

describe('SaveChapter', () => {
  it('persists chapter changes and returns the updated book', async () => {
    const repo = new InMemoryBookRepository();
    const created = await new CreateBook(repo, fixedNow).execute({ title: 'Book' });
    const { chapter } = await new AddChapter(repo, fixedNow).execute({ bookId: created.id });
    const updated = await new SaveChapter(repo, fixedNow).execute({
      bookId: created.id,
      chapterId: chapter.id,
      title: 'New title',
      content: 'Some prose here.',
    });
    expect(updated.chapters[0]).toMatchObject({
      title: 'New title',
      content: 'Some prose here.',
    });
    expect((await repo.get(created.id))?.chapters[0]?.content).toBe('Some prose here.');
  });

  it('throws when the book is missing', async () => {
    const repo = new InMemoryBookRepository();
    await expect(
      new SaveChapter(repo, fixedNow).execute({ bookId: 'nope', chapterId: 'c', content: 'x' }),
    ).rejects.toMatchObject({ code: 'BOOK_NOT_FOUND' });
  });

  it('propagates chapter domain errors', async () => {
    const repo = new InMemoryBookRepository();
    const created = await new CreateBook(repo, fixedNow).execute({ title: 'Book' });
    await expect(
      new SaveChapter(repo, fixedNow).execute({
        bookId: created.id,
        chapterId: 'missing',
        content: 'x',
      }),
    ).rejects.toBeInstanceOf(DomainError);
  });
});

describe('UpdateBookDetails', () => {
  it('updates metadata and persists it', async () => {
    const repo = new InMemoryBookRepository();
    const created = await new CreateBook(repo, fixedNow).execute({ title: 'Book' });
    const updated = await new UpdateBookDetails(repo, fixedNow).execute({
      bookId: created.id,
      author: 'Ada Lovelace',
      description: 'Notes on the engine.',
    });
    expect(updated.author).toBe('Ada Lovelace');
    expect((await repo.get(created.id))?.description).toBe('Notes on the engine.');
  });

  it('throws when the book is missing', async () => {
    const repo = new InMemoryBookRepository();
    await expect(
      new UpdateBookDetails(repo, fixedNow).execute({ bookId: 'nope', title: 'X' }),
    ).rejects.toMatchObject({ code: 'BOOK_NOT_FOUND' });
  });
});

describe('ExportBook', () => {
  let repo: InMemoryBookRepository;
  let exporter: ExportBook;

  beforeEach(() => {
    repo = new InMemoryBookRepository();
    exporter = new ExportBook(repo, [new MarkdownBookExporter()]);
  });

  it('renders a markdown manuscript with a slugged filename', async () => {
    const created = await new CreateBook(repo, fixedNow).execute({
      title: 'Café Launch Guide!',
      author: 'Ada',
    });
    const { chapter } = await new AddChapter(repo, fixedNow).execute({
      bookId: created.id,
      title: 'Start Here',
    });
    await new SaveChapter(repo, fixedNow).execute({
      bookId: created.id,
      chapterId: chapter.id,
      content: 'Hello readers.',
    });
    const result = await exporter.execute({ bookId: created.id, format: 'markdown' });
    expect(result.filename).toBe('cafe-launch-guide.md');
    expect(result.mimeType).toBe('text/markdown;charset=utf-8');
    expect(result.content).toContain('# Café Launch Guide!');
    expect(result.content).toContain('By Ada');
    expect(result.content).toContain('## Start Here');
    expect(result.content).toContain('Hello readers.');
  });

  it('rejects formats without an exporter', async () => {
    const created = await new CreateBook(repo, fixedNow).execute({ title: 'Book' });
    await expect(exporter.execute({ bookId: created.id, format: 'docx' })).rejects.toMatchObject({
      code: 'UNSUPPORTED_EXPORT_FORMAT',
    });
  });

  it('throws when the book is missing', async () => {
    await expect(exporter.execute({ bookId: 'nope', format: 'markdown' })).rejects.toMatchObject({
      code: 'BOOK_NOT_FOUND',
    });
  });

  it('slugifies titles safely', () => {
    expect(slugify('  Hello, World!  ')).toBe('hello-world');
    expect(slugify('---')).toBe('untitled-book');
    expect(slugify('Crème Brûlée')).toBe('creme-brulee');
  });
});

describe('SuggestChapterDraft', () => {
  function makeProvider(response = 'Generated prose.'): AiProvider & {
    calls: AiCompletionRequest[];
  } {
    const calls: AiCompletionRequest[] = [];
    return {
      id: 'fake',
      calls,
      complete: vi.fn(async (request: AiCompletionRequest) => {
        calls.push(request);
        return { text: response, model: 'fake-model', provider: 'fake' };
      }),
    };
  }

  it('sends book and chapter context to the provider', async () => {
    const repo = new InMemoryBookRepository();
    const book = await new CreateBook(repo, fixedNow).execute({
      title: 'Focus',
      subtitle: 'A short guide',
      author: 'Ada',
      description: 'How to finish a book.',
    });
    const { chapter } = await new AddChapter(repo, fixedNow).execute({
      bookId: book.id,
      title: 'First Steps',
    });
    await new SaveChapter(repo, fixedNow).execute({
      bookId: book.id,
      chapterId: chapter.id,
      content: 'The first morning felt different.',
    });
    const provider = makeProvider();
    const suggestion = await new SuggestChapterDraft(repo, provider).execute({
      bookId: book.id,
      chapterId: chapter.id,
      instruction: 'Keep it practical.',
    });
    expect(suggestion).toEqual({
      draft: 'Generated prose.',
      providerId: 'fake',
      model: 'fake-model',
    });
    expect(provider.calls).toHaveLength(1);
    const messages = provider.calls[0]!.messages;
    expect(messages[0]?.role).toBe('system');
    const userPrompt = messages[1]?.content ?? '';
    expect(userPrompt).toContain('Book title: Focus');
    expect(userPrompt).toContain('Subtitle: A short guide');
    expect(userPrompt).toContain('Author: Ada');
    expect(userPrompt).toContain('How to finish a book.');
    expect(userPrompt).toContain('First Steps');
    expect(userPrompt).toContain('The first morning felt different.');
    expect(userPrompt).toContain('Author instruction: Keep it practical.');
  });

  it('throws when the book or chapter is missing', async () => {
    const repo = new InMemoryBookRepository();
    const useCase = new SuggestChapterDraft(repo, makeProvider());
    await expect(useCase.execute({ bookId: 'nope', chapterId: 'c' })).rejects.toMatchObject({
      code: 'BOOK_NOT_FOUND',
    });
    const book = await new CreateBook(repo, fixedNow).execute({ title: 'Book' });
    await expect(useCase.execute({ bookId: book.id, chapterId: 'nope' })).rejects.toMatchObject({
      code: 'CHAPTER_NOT_FOUND',
    });
  });

  it('builds prompts for a sparse book and truncates long chapters', () => {
    const book = createBook({ title: 'Sparse', id: 'b1', now: new Date('2026-01-01') });
    const added = addChapterToBook(book, { title: 'Only', id: 'c1', now: new Date('2026-01-01') });
    const sparsePrompt = buildChapterPrompt(added.book, added.chapter)[1]!.content;
    expect(sparsePrompt).toContain('Existing chapter text: (none yet)');
    expect(sparsePrompt).not.toContain('Subtitle:');
    expect(sparsePrompt).not.toContain('Author:');
    expect(sparsePrompt).not.toContain('Book description:');
    expect(sparsePrompt).not.toContain('Author instruction:');

    const longChapter = {
      ...added.chapter,
      content: `${'a'.repeat(50)}TAIL_MARKER${'b'.repeat(6000)}`,
    };
    const truncated = buildChapterPrompt({ ...added.book, chapters: [longChapter] }, longChapter);
    const prompt = truncated[1]!.content;
    expect(prompt).toContain('Existing chapter text:');
    expect(prompt).not.toContain('TAIL_MARKER');
    expect(prompt).toContain('bbb');
  });
});
