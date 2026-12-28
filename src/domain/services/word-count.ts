import type { Book } from '../entities/book';

/**
 * Counts words in manuscript text. Whitespace splits words; tokens with no
 * letters or digits (for example a lone dash) are ignored.
 *
 * @param text - Raw manuscript text.
 * @returns Number of words in the text.
 */
export function countWords(text: string): number {
  const tokens = text.trim().split(/\s+/);
  if (tokens.length === 1 && tokens[0] === '') return 0;
  return tokens.filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

/**
 * Counts the total words across every chapter in a book.
 *
 * @param book - Book to measure.
 * @returns Total word count for the manuscript.
 */
export function countBookWords(book: Book): number {
  return book.chapters.reduce((total, chapter) => total + countWords(chapter.content), 0);
}

/**
 * Estimates reading time for a word count at 250 words per minute.
 *
 * @param words - Number of words.
 * @returns Whole minutes, rounded up, with a minimum of one minute for non-empty text.
 */
export function estimateReadingMinutes(words: number): number {
  if (words <= 0) return 0;
  return Math.ceil(words / 250);
}
