import type { AiProvider } from '../ports/ai-provider';
import type { BookRepository } from '../ports/book-repository';
import { MarkdownBookExporter } from '../infra/exporters/markdown-book-exporter';
import { InMemoryBookRepository } from '../infra/repositories/in-memory-book-repository';
import {
  LocalStorageBookRepository,
  type StorageLike,
} from '../infra/repositories/local-storage-book-repository';
import { AddChapter } from '../usecases/add-chapter';
import { CreateBook } from '../usecases/create-book';
import { ExportBook } from '../usecases/export-book';
import { ListBooks } from '../usecases/list-books';
import { SaveChapter } from '../usecases/save-chapter';
import { SuggestChapterDraft } from '../usecases/suggest-chapter-draft';
import { UpdateBookDetails } from '../usecases/update-book-details';

/** Overrides used by tests or by future platform integrations. */
export interface ContainerOptions {
  books?: BookRepository;
  storage?: StorageLike | null;
  now?: () => Date;
  aiProvider?: AiProvider;
}

/** Fully wired application services consumed by the UI layer. */
export interface AppContainer {
  readonly books: BookRepository;
  readonly listBooks: ListBooks;
  readonly createBook: CreateBook;
  readonly updateBookDetails: UpdateBookDetails;
  readonly addChapter: AddChapter;
  readonly saveChapter: SaveChapter;
  readonly exportBook: ExportBook;
  readonly suggestChapterDraft?: SuggestChapterDraft;
}

/**
 * Picks the localStorage-backed repository when a web storage object is
 * available, and falls back to volatile memory otherwise.
 *
 * @param storage - Explicit storage override. Omit to auto-detect `window.localStorage`.
 * @returns A book repository for this runtime.
 */
export function resolveBookRepository(storage?: StorageLike | null): BookRepository {
  if (storage) return new LocalStorageBookRepository(storage);
  if (storage === undefined && typeof window !== 'undefined') {
    try {
      if (window.localStorage) return new LocalStorageBookRepository(window.localStorage);
    } catch {
      return new InMemoryBookRepository();
    }
  }
  return new InMemoryBookRepository();
}

/**
 * Composition root: the only place that knows concrete adapters. UI code
 * receives an `AppContainer` and depends on use cases, never on `src/infra`.
 *
 * @param options - Optional repository, storage, clock, and AI provider overrides.
 * @returns Wired use cases and the active repository.
 */
export function createContainer(options: ContainerOptions = {}): AppContainer {
  const books = options.books ?? resolveBookRepository(options.storage);
  const now = options.now ?? (() => new Date());
  const exporters = [new MarkdownBookExporter()];
  const container: AppContainer = {
    books,
    listBooks: new ListBooks(books),
    createBook: new CreateBook(books, now),
    updateBookDetails: new UpdateBookDetails(books, now),
    addChapter: new AddChapter(books, now),
    saveChapter: new SaveChapter(books, now),
    exportBook: new ExportBook(books, exporters),
    ...(options.aiProvider
      ? { suggestChapterDraft: new SuggestChapterDraft(books, options.aiProvider) }
      : {}),
  };
  return container;
}
