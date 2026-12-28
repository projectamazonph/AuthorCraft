import { describe, expect, it } from 'vitest';
import { createBook, addChapterToBook } from '../../../src/domain/entities/book';
import {
  countBookWords,
  countWords,
  estimateReadingMinutes,
} from '../../../src/domain/services/word-count';

describe('countWords', () => {
  it('returns zero for empty or whitespace-only text', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   \n\t ')).toBe(0);
  });

  it('ignores punctuation-only tokens', () => {
    expect(countWords('Hello , world -- again')).toBe(3);
    expect(countWords('One two three.')).toBe(3);
  });

  it('counts numbers and unicode words', () => {
    expect(countWords('2026 is the year of the ebook')).toBe(7);
    expect(countWords('café résumé')).toBe(2);
  });
});

describe('countBookWords', () => {
  it('sums words across all chapters', () => {
    const first = addChapterToBook(createBook({ title: 'Book', id: 'b1' }), {
      title: 'One',
      id: 'c1',
    });
    const book = {
      ...first.book,
      chapters: [{ ...first.chapter, content: 'one two three' }],
    };
    const second = addChapterToBook(book, { title: 'Two', id: 'c2' });
    const withContent = {
      ...second.book,
      chapters: second.book.chapters.map((chapter) =>
        chapter.id === 'c2' ? { ...chapter, content: 'four five' } : chapter,
      ),
    };
    expect(countBookWords(withContent)).toBe(5);
  });
});

describe('estimateReadingMinutes', () => {
  it('returns zero for zero words and rounds up otherwise', () => {
    expect(estimateReadingMinutes(0)).toBe(0);
    expect(estimateReadingMinutes(1)).toBe(1);
    expect(estimateReadingMinutes(250)).toBe(1);
    expect(estimateReadingMinutes(251)).toBe(2);
  });
});
