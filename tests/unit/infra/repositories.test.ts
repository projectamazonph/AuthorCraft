import { describe, expect, it } from 'vitest';
import { createBook, type Book } from '../../../src/domain/entities/book';
import { InMemoryBookRepository } from '../../../src/infra/repositories/in-memory-book-repository';
import {
  LIBRARY_STORAGE_KEY,
  LocalStorageBookRepository,
  type StorageLike,
} from '../../../src/infra/repositories/local-storage-book-repository';

const now = () => new Date('2026-01-01T00:00:00.000Z');

function book(id: string, title: string): Book {
  return createBook({ id, title, now: now() });
}

class MemoryStorage implements StorageLike {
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

describe('InMemoryBookRepository', () => {
  it('saves, lists, gets, and removes books', async () => {
    const repo = new InMemoryBookRepository();
    await repo.save(book('a', 'Alpha'));
    await repo.save(book('b', 'Beta'));
    expect((await repo.list()).map((item) => item.title)).toEqual(['Alpha', 'Beta']);
    expect((await repo.get('a'))?.title).toBe('Alpha');
    expect(await repo.get('missing')).toBeNull();
    await repo.remove('a');
    expect((await repo.list()).map((item) => item.id)).toEqual(['b']);
  });

  it('replaces an existing book on save and isolates copies', async () => {
    const repo = new InMemoryBookRepository();
    await repo.save(book('a', 'Alpha'));
    await repo.save(book('a', 'Alpha revised'));
    expect(await repo.list()).toHaveLength(1);
    const loaded = await repo.get('a');
    expect(loaded?.title).toBe('Alpha revised');
    loaded!.title = 'Mutated outside';
    expect((await repo.get('a'))?.title).toBe('Alpha revised');
  });
});

describe('LocalStorageBookRepository', () => {
  it('persists books under the library key and reads them back', async () => {
    const storage = new MemoryStorage();
    const repo = new LocalStorageBookRepository(storage);
    await repo.save(book('a', 'Alpha'));
    const raw = storage.getItem(LIBRARY_STORAGE_KEY);
    expect(raw).toContain('Alpha');
    expect((await repo.list()).map((item) => item.id)).toEqual(['a']);
    const reopened = new LocalStorageBookRepository(storage);
    expect((await reopened.get('a'))?.title).toBe('Alpha');
  });

  it('supports a custom storage key', async () => {
    const storage = new MemoryStorage();
    const repo = new LocalStorageBookRepository(storage, 'custom.key');
    await repo.save(book('a', 'Alpha'));
    expect(storage.getItem('custom.key')).toContain('Alpha');
    expect(storage.getItem(LIBRARY_STORAGE_KEY)).toBeNull();
  });

  it('returns an empty list for missing or corrupt data', async () => {
    const storage = new MemoryStorage();
    const repo = new LocalStorageBookRepository(storage);
    expect(await repo.list()).toEqual([]);
    storage.setItem(LIBRARY_STORAGE_KEY, '{not json');
    expect(await repo.list()).toEqual([]);
    storage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify({ books: [] }));
    expect(await repo.list()).toEqual([]);
    storage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify([{ id: 'bad' }, book('a', 'Alpha')]));
    expect((await repo.list()).map((item) => item.id)).toEqual(['a']);
  });

  it('removes a book and keeps the rest', async () => {
    const repo = new LocalStorageBookRepository(new MemoryStorage());
    await repo.save(book('a', 'Alpha'));
    await repo.save(book('b', 'Beta'));
    await repo.remove('a');
    expect((await repo.list()).map((item) => item.id)).toEqual(['b']);
    await repo.remove('missing');
    expect(await repo.list()).toHaveLength(1);
  });
});
