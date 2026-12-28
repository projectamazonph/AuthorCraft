import { orderedChapters, type Book, type Chapter } from '../domain/entities/book';
import type { AiMessage, AiProvider } from '../ports/ai-provider';
import type { BookRepository } from '../ports/book-repository';
import { UseCaseError } from './errors';

/** Input accepted by the AI draft suggestion use case. */
export interface SuggestChapterDraftRequest {
  bookId: string;
  chapterId: string;
  instruction?: string;
}

/** A draft returned by the AI provider. The author decides whether to keep it. */
export interface ChapterDraftSuggestion {
  readonly draft: string;
  readonly providerId: string;
  readonly model: string;
}

/** Maximum number of existing manuscript characters sent as chapter context. */
const CONTEXT_CHARACTER_LIMIT = 6000;

/**
 * Builds the chat messages that ask a provider to continue or start a chapter.
 * Book metadata and outline summaries become context so suggestions stay
 * consistent with the rest of the manuscript.
 *
 * @param book - Book being written.
 * @param chapter - Chapter that needs prose.
 * @param instruction - Optional direction from the author for this draft.
 * @returns System and user messages ready for any `AiProvider`.
 */
export function buildChapterPrompt(
  book: Book,
  chapter: Chapter,
  instruction?: string,
): AiMessage[] {
  const outline = orderedChapters(book)
    .map((item, index) => `${index + 1}. ${item.title}${item.summary ? `: ${item.summary}` : ''}`)
    .join('\n');
  const existing =
    chapter.content.trim().length > CONTEXT_CHARACTER_LIMIT
      ? chapter.content.slice(-CONTEXT_CHARACTER_LIMIT)
      : chapter.content;
  const details = [
    `Book title: ${book.title}`,
    book.subtitle ? `Subtitle: ${book.subtitle}` : null,
    book.author ? `Author: ${book.author}` : null,
    book.description ? `Book description: ${book.description}` : null,
    `Outline:\n${outline}`,
    `Current chapter: ${chapter.title}`,
    existing.trim() ? `Existing chapter text:\n${existing}` : 'Existing chapter text: (none yet)',
    instruction?.trim() ? `Author instruction: ${instruction.trim()}` : null,
  ]
    .filter((line): line is string => line !== null)
    .join('\n\n');

  return [
    {
      role: 'system',
      content:
        'You are a developmental editor helping an author draft an ebook. Match the voice and tense of the existing manuscript. Continue the chapter naturally from where it stops. Return only the new prose, with no headings, commentary, or quotation marks around it.',
    },
    { role: 'user', content: details },
  ];
}

/**
 * Asks the configured AI provider for a chapter draft without saving it. The
 * author reviews and inserts the suggestion manually.
 */
export class SuggestChapterDraft {
  private readonly books: BookRepository;
  private readonly provider: AiProvider;

  /**
   * Wires the use case to its repository and AI provider.
   *
   * @param books - Repository that stores books.
   * @param provider - AI provider used to generate prose.
   */
  constructor(books: BookRepository, provider: AiProvider) {
    this.books = books;
    this.provider = provider;
  }

  /**
   * Generates a draft for a chapter.
   *
   * @param request - Book id, chapter id, and optional author instruction.
   * @returns The generated draft and provider metadata.
   * @throws {UseCaseError} When the book or chapter does not exist.
   */
  async execute(request: SuggestChapterDraftRequest): Promise<ChapterDraftSuggestion> {
    const book = await this.books.get(request.bookId);
    if (!book) {
      throw new UseCaseError(
        'BOOK_NOT_FOUND',
        'That book is no longer in your library. Pick another book or create a new one.',
      );
    }
    const chapter = book.chapters.find((item) => item.id === request.chapterId);
    if (!chapter) {
      throw new UseCaseError(
        'CHAPTER_NOT_FOUND',
        'That chapter is no longer in the outline. Pick another chapter and try again.',
      );
    }
    const completion = await this.provider.complete({
      messages: buildChapterPrompt(book, chapter, request.instruction),
    });
    return {
      draft: completion.text,
      providerId: completion.provider,
      model: completion.model,
    };
  }
}
