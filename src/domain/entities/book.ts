import { DomainError } from '../errors';

/** Stable identifier for a book. */
export type BookId = string;

/** Stable identifier for a chapter inside a book. */
export type ChapterId = string;

/** Lifecycle state of a chapter draft. */
export type ChapterStatus = 'draft' | 'revising' | 'done';

/** A chapter belongs to exactly one book and sits at a zero-based position. */
export interface Chapter {
  readonly id: ChapterId;
  readonly bookId: BookId;
  title: string;
  content: string;
  summary: string;
  position: number;
  status: ChapterStatus;
  updatedAt: string;
}

/** A book project with an ordered outline of chapters. */
export interface Book {
  readonly id: BookId;
  title: string;
  subtitle: string;
  author: string;
  description: string;
  chapters: Chapter[];
  readonly createdAt: string;
  updatedAt: string;
}

/** Input for creating a new book project. */
export interface CreateBookInput {
  title: string;
  author?: string;
  subtitle?: string;
  description?: string;
  id?: string;
  now?: Date;
}

/** Input for appending a chapter to a book. */
export interface CreateChapterInput {
  title: string;
  id?: string;
  now?: Date;
}

/** Editable book metadata. */
export interface BookDetailsPatch {
  title?: string;
  subtitle?: string;
  author?: string;
  description?: string;
}

/** Default book title used for quick "New book" actions. */
export const DEFAULT_BOOK_TITLE = 'Untitled book';

/** Default chapter title used when a new chapter is added from the outline. */
export const DEFAULT_CHAPTER_TITLE = 'Untitled chapter';

/**
 * Generates a unique identifier for a new entity.
 *
 * @returns A UUID string when the runtime provides `crypto.randomUUID`.
 */
function newId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Normalizes and validates a book title.
 *
 * @param title - Raw title text.
 * @returns The trimmed title.
 * @throws {DomainError} When the title is empty after trimming.
 */
function requireTitle(title: string): string {
  const trimmed = title.trim();
  if (trimmed.length === 0) {
    throw new DomainError('BOOK_TITLE_REQUIRED', 'A book needs a title before it can be saved.');
  }
  return trimmed;
}

/**
 * Creates a new, empty book project.
 *
 * @param input - Title, optional metadata, and optional id/clock overrides for tests.
 * @returns A new book with no chapters.
 * @throws {DomainError} When the title is blank.
 */
export function createBook(input: CreateBookInput): Book {
  const now = (input.now ?? new Date()).toISOString();
  return {
    id: input.id ?? newId(),
    title: requireTitle(input.title),
    subtitle: input.subtitle?.trim() ?? '',
    author: input.author?.trim() ?? '',
    description: input.description?.trim() ?? '',
    chapters: [],
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Updates editable book metadata and bumps `updatedAt`.
 *
 * @param book - Book to update.
 * @param patch - Fields to change. Omitted fields keep their current value.
 * @param now - Timestamp for the update.
 * @returns A new book object; the input book is not mutated.
 * @throws {DomainError} When the patched title is blank.
 */
export function updateBookDetails(
  book: Book,
  patch: BookDetailsPatch,
  now: Date = new Date(),
): Book {
  const nextTitle = patch.title === undefined ? book.title : requireTitle(patch.title);
  return {
    ...book,
    title: nextTitle,
    subtitle: patch.subtitle === undefined ? book.subtitle : patch.subtitle.trim(),
    author: patch.author === undefined ? book.author : patch.author.trim(),
    description: patch.description === undefined ? book.description : patch.description.trim(),
    updatedAt: now.toISOString(),
  };
}

/**
 * Appends a new chapter at the end of the outline and bumps `updatedAt`.
 *
 * @param book - Book that will own the chapter.
 * @param input - Chapter title and optional id/clock overrides for tests.
 * @returns The updated book and the newly created chapter.
 * @throws {DomainError} When the chapter title is blank.
 */
export function addChapterToBook(
  book: Book,
  input: CreateChapterInput,
): { book: Book; chapter: Chapter } {
  const title = input.title.trim();
  if (title.length === 0) {
    throw new DomainError(
      'CHAPTER_TITLE_REQUIRED',
      'A chapter needs a title before it can be added to the outline.',
    );
  }
  const now = (input.now ?? new Date()).toISOString();
  const position =
    book.chapters.length === 0
      ? 0
      : Math.max(...book.chapters.map((chapter) => chapter.position)) + 1;
  const chapter: Chapter = {
    id: input.id ?? newId(),
    bookId: book.id,
    title,
    content: '',
    summary: '',
    position,
    status: 'draft',
    updatedAt: now,
  };
  return {
    book: { ...book, chapters: [...book.chapters, chapter], updatedAt: now },
    chapter,
  };
}

/**
 * Updates a chapter's title and/or content, then bumps timestamps.
 *
 * @param book - Book that owns the chapter.
 * @param chapterId - Identifier of the chapter to update.
 * @param patch - Title and/or content changes.
 * @param patch.title - Replacement chapter title.
 * @param patch.content - Replacement chapter prose.
 * @param patch.summary - Replacement summary used as AI context later.
 * @param patch.status - Writing status for the chapter.
 * @param now - Timestamp for the update.
 * @returns A new book object; the input book is not mutated.
 * @throws {DomainError} When the chapter is missing or the new title is blank.
 */
export function updateChapter(
  book: Book,
  chapterId: ChapterId,
  patch: { title?: string; content?: string; summary?: string; status?: ChapterStatus },
  now: Date = new Date(),
): Book {
  const index = book.chapters.findIndex((chapter) => chapter.id === chapterId);
  if (index === -1) {
    throw new DomainError(
      'CHAPTER_NOT_FOUND',
      'That chapter is no longer in the outline. Refresh the book and try again.',
    );
  }
  const existing = book.chapters[index] as Chapter;
  let nextTitle = existing.title;
  if (patch.title !== undefined) {
    const trimmed = patch.title.trim();
    if (trimmed.length === 0) {
      throw new DomainError(
        'CHAPTER_TITLE_REQUIRED',
        'A chapter needs a title before it can be saved.',
      );
    }
    nextTitle = trimmed;
  }
  const updated: Chapter = {
    ...existing,
    title: nextTitle,
    content: patch.content === undefined ? existing.content : patch.content,
    summary: patch.summary === undefined ? existing.summary : patch.summary.trim(),
    status: patch.status === undefined ? existing.status : patch.status,
    updatedAt: now.toISOString(),
  };
  const chapters = [...book.chapters];
  chapters[index] = updated;
  return { ...book, chapters, updatedAt: now.toISOString() };
}

/**
 * Returns the chapters of a book in outline order.
 *
 * @param book - Book whose outline should be read.
 * @returns A new array sorted by `position`, then by title as a tie-breaker.
 */
export function orderedChapters(book: Book): Chapter[] {
  return [...book.chapters].sort(
    (a, b) => a.position - b.position || a.title.localeCompare(b.title),
  );
}
