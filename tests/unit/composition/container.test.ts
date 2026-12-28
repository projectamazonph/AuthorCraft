import { describe, expect, it } from 'vitest';
import { createContainer, resolveBookRepository } from '../../../src/composition/container';
import { InMemoryBookRepository } from '../../../src/infra/repositories/in-memory-book-repository';
import { LocalStorageBookRepository } from '../../../src/infra/repositories/local-storage-book-repository';
import type { AiProvider } from '../../../src/ports/ai-provider';

class MemoryStorage {
  readonly entries = new Map<string, string>();
  getItem(key: string): string | null {
    return this.entries.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.entries.set(key, value);
  }
  removeItem(key: string): void {
    this.entries.delete(key);
  }
}

describe('createContainer', () => {
  it('wires the core services with an in-memory repository when requested', async () => {
    const container = createContainer({ storage: null, now: () => new Date('2026-01-01') });
    expect(container.books).toBeInstanceOf(InMemoryBookRepository);
    const book = await container.createBook.execute({ title: 'Focus' });
    const listed = await container.listBooks.execute();
    expect(listed.map((item) => item.id)).toEqual([book.id]);
    expect(container.suggestChapterDraft).toBeUndefined();
  });

  it('uses an injected repository and AI provider', async () => {
    const books = new InMemoryBookRepository();
    const aiProvider: AiProvider = {
      id: 'fake',
      complete: async () => ({ text: 'Draft', model: 'fake-model', provider: 'fake' }),
    };
    const container = createContainer({ books, aiProvider });
    expect(container.books).toBe(books);
    expect(container.suggestChapterDraft).toBeDefined();
    const book = await container.createBook.execute({ title: 'AI Book' });
    const { chapter } = await container.addChapter.execute({ bookId: book.id, title: 'One' });
    const draft = await container.suggestChapterDraft!.execute({
      bookId: book.id,
      chapterId: chapter.id,
    });
    expect(draft.draft).toBe('Draft');
  });

  it('wires the export service for markdown', async () => {
    const container = createContainer({ storage: null });
    const book = await container.createBook.execute({ title: 'Export Me' });
    const result = await container.exportBook.execute({ bookId: book.id, format: 'markdown' });
    expect(result.filename).toBe('export-me.md');
    expect(result.content).toContain('# Export Me');
  });
});

describe('resolveBookRepository', () => {
  it('returns a storage-backed repository when storage is provided', async () => {
    const storage = new MemoryStorage();
    const repo = resolveBookRepository(storage);
    expect(repo).toBeInstanceOf(LocalStorageBookRepository);
    const container = createContainer({ storage });
    const book = await container.createBook.execute({ title: 'Persisted' });
    expect(storage.getItem('authorcraft.library.v1')).toContain(book.id);
  });

  it('falls back to memory when storage is null', () => {
    expect(resolveBookRepository(null)).toBeInstanceOf(InMemoryBookRepository);
  });

  it('auto-detects window.localStorage when storage is omitted', async () => {
    const repo = resolveBookRepository();
    expect(repo).toBeInstanceOf(LocalStorageBookRepository);
  });
});
