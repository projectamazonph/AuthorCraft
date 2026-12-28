import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../src/app/App';
import { createContainer } from '../../src/composition/container';
import { addChapterToBook, createBook } from '../../src/domain/entities/book';
import { InMemoryBookRepository } from '../../src/infra/repositories/in-memory-book-repository';

function setup(books = new InMemoryBookRepository()) {
  const container = createContainer({
    books,
    now: () => new Date('2026-02-01T10:00:00.000Z'),
  });
  const user = userEvent.setup();
  const view = render(<App container={container} />);
  return { books, container, user, view };
}

describe('App workspace', () => {
  it('creates a book, adds a chapter, writes, and keeps the draft after a remount', async () => {
    const { books, user, view } = setup();
    expect(await screen.findByText('Write your next book')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: /new book/i })[0]!);
    await waitFor(() => expect(screen.getByLabelText('Book title')).toHaveValue('Untitled book'));
    expect(screen.getByText('Start the first chapter')).toBeInTheDocument();

    const bookTitle = screen.getByLabelText('Book title');
    await user.clear(bookTitle);
    await user.type(bookTitle, 'The Quiet Launch{Enter}');
    await waitFor(() =>
      expect(
        within(screen.getByLabelText('Library and outline')).getByText('The Quiet Launch'),
      ).toBeInTheDocument(),
    );

    await user.click(screen.getAllByRole('button', { name: /add chapter/i })[0]!);
    const chapterTitle = await screen.findByLabelText('Chapter title');
    await user.clear(chapterTitle);
    await user.type(chapterTitle, 'Opening');

    const editor = screen.getByLabelText('Chapter text');
    await user.type(editor, 'One two three');

    expect(screen.getByText('3 words in chapter')).toBeInTheDocument();
    expect(screen.getByText('3 words in book')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Saved to this device')).toBeInTheDocument());

    const stored = await books.list();
    const book = stored[0]!;
    expect(book.title).toBe('The Quiet Launch');
    expect(book.chapters).toHaveLength(1);
    expect(book.chapters[0]).toMatchObject({ title: 'Opening', content: 'One two three' });
    expect(
      within(screen.getByLabelText('Library and outline')).getByText('1 chapter'),
    ).toBeInTheDocument();

    view.unmount();
    setup(books);
    expect(await screen.findByDisplayValue('The Quiet Launch')).toBeInTheDocument();
    expect(await screen.findByLabelText('Chapter title')).toHaveValue('Opening');
    expect(screen.getByLabelText('Chapter text')).toHaveValue('One two three');
    expect(screen.getByText('3 words in chapter')).toBeInTheDocument();
  });

  it('loads seeded books and switches between chapters and books', async () => {
    const repo = new InMemoryBookRepository();
    const first = addChapterToBook(
      createBook({ id: 'b1', title: 'First Book', now: new Date('2026-01-01') }),
      { id: 'c1', title: 'Chapter One', now: new Date('2026-01-01') },
    );
    const second = addChapterToBook(
      createBook({ id: 'b2', title: 'Second Book', now: new Date('2026-01-02') }),
      { id: 'c2', title: 'Chapter Two', now: new Date('2026-01-02') },
    );
    await repo.save({
      ...first.book,
      chapters: [{ ...first.chapter, content: 'Alpha beta' }],
    });
    await repo.save({
      ...second.book,
      chapters: [{ ...second.chapter, content: 'Gamma' }],
    });

    const { user } = setup(repo);
    const sidebar = await screen.findByLabelText('Library and outline');
    await waitFor(() => expect(within(sidebar).getByText('Second Book')).toBeInTheDocument());
    expect(screen.getByLabelText('Book title')).toHaveValue('Second Book');
    expect(screen.getByLabelText('Chapter text')).toHaveValue('Gamma');

    await user.click(within(sidebar).getByRole('button', { name: /first book/i }));
    expect(screen.getByLabelText('Book title')).toHaveValue('First Book');
    expect(screen.getByLabelText('Chapter text')).toHaveValue('Alpha beta');
    expect(screen.getByText('2 words in chapter')).toBeInTheDocument();
  });

  it('opens the Markdown export dialog, copies, handles clipboard failure, and closes with Escape', async () => {
    const repo = new InMemoryBookRepository();
    const seeded = addChapterToBook(
      createBook({ id: 'b1', title: 'Focus', author: 'Ada', now: new Date('2026-01-01') }),
      { id: 'c1', title: 'Begin', now: new Date('2026-01-01') },
    );
    await repo.save({
      ...seeded.book,
      chapters: [{ ...seeded.chapter, content: 'Hello readers.' }],
    });

    const { user } = setup(repo);
    await screen.findByLabelText('Chapter text');
    // userEvent.setup stubs the clipboard, so install our spy after setup.
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await user.click(screen.getByRole('button', { name: /^export$/i }));

    const dialog = await screen.findByRole('dialog', { name: 'Export manuscript' });
    expect(within(dialog).getByText('Markdown file: focus.md')).toBeInTheDocument();
    expect(dialog.querySelector('pre')?.textContent).toContain('# Focus');
    expect(dialog.querySelector('pre')?.textContent).toContain('## Begin');
    expect(dialog.querySelector('pre')?.textContent).toContain('Hello readers.');

    await user.click(within(dialog).getByRole('button', { name: /copy markdown/i }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Hello readers.'));
    expect(await screen.findByText('Manuscript copied to the clipboard.')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /^close$/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    writeText.mockRejectedValueOnce(new Error('denied'));
    await user.click(screen.getByRole('button', { name: /dismiss message/i }));
    await user.click(screen.getByRole('button', { name: /^export$/i }));
    const reopened = await screen.findByRole('dialog');
    await user.click(within(reopened).getByRole('button', { name: /copy markdown/i }));
    expect(
      await screen.findByText('Clipboard access is blocked. Select the text and copy it manually.'),
    ).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('explains how to recover when a file download is unavailable', async () => {
    const repo = new InMemoryBookRepository();
    await repo.save(createBook({ id: 'b1', title: 'Offline', now: new Date('2026-01-01') }));
    const original = URL.createObjectURL;
    Object.defineProperty(URL, 'createObjectURL', {
      value: () => {
        throw new Error('unsupported');
      },
      configurable: true,
    });
    try {
      const { user } = setup(repo);
      await screen.findByDisplayValue('Offline');
      await user.click(screen.getByRole('button', { name: /^export$/i }));
      const dialog = await screen.findByRole('dialog');
      await user.click(within(dialog).getByRole('button', { name: /download \.md/i }));
      expect(
        await screen.findByText(
          'This preview cannot save files. Use Copy to move the manuscript into your editor.',
        ),
      ).toBeInTheDocument();
    } finally {
      Object.defineProperty(URL, 'createObjectURL', { value: original, configurable: true });
    }
  });

  it('restores the previous book title and chapter title when left blank', async () => {
    const repo = new InMemoryBookRepository();
    const seeded = addChapterToBook(
      createBook({ id: 'b1', title: 'Steady Title', now: new Date('2026-01-01') }),
      { id: 'c1', title: 'Steady Chapter', now: new Date('2026-01-01') },
    );
    await repo.save(seeded.book);
    const { user } = setup(repo);
    await screen.findByDisplayValue('Steady Title');

    const bookTitle = screen.getByLabelText('Book title');
    await user.clear(bookTitle);
    await user.tab();
    expect(bookTitle).toHaveValue('Steady Title');

    const chapterTitle = await screen.findByLabelText('Chapter title');
    await user.clear(chapterTitle);
    await user.tab();
    expect(chapterTitle).toHaveValue('Steady Chapter');
    expect((await repo.get('b1'))?.title).toBe('Steady Title');
  });

  it('shows the assistant placeholder for the v0.2 milestone', async () => {
    setup(new InMemoryBookRepository());
    const assistant = await screen.findByLabelText('Assistant');
    expect(within(assistant).getByText('AI help arrives in v0.2')).toBeInTheDocument();
    expect(within(assistant).getByText('v0.2')).toBeInTheDocument();
  });
});
