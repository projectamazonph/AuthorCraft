import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpenText, Download, Export, Feather, Plus, Sparkle, X } from '@phosphor-icons/react';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { createContainer, type AppContainer } from '../composition/container';
import { orderedChapters, type Book, type Chapter } from '../domain/entities/book';
import { countWords } from '../domain/services/word-count';
import type { ExportResult } from '../usecases/export-book';

/** Props for the root application component. */
export interface AppProps {
  /** Optional pre-wired container, primarily for tests and previews. */
  container?: AppContainer;
}

/** Save indicator states shown in the status bar. */
type SaveState = 'idle' | 'saving' | 'saved';

/**
 * Converts an unknown thrown value into a sentence the author can act on.
 *
 * @param error - Thrown value from a use case or adapter.
 * @returns A message safe to display in the UI.
 */
function describeError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Something went wrong. Try again, and reload the app if the problem continues.';
}

/**
 * AuthorCraft workspace: library and outline on the left, chapter editor in
 * the center, AI assistant panel on the right. Writes save on every change to
 * the local repository supplied by the composition root.
 *
 * @param props - Optional container override.
 * @param props.container - Optional container override supplied by tests or host shells.
 * @returns The root workspace element.
 */
export function App({ container }: AppProps) {
  const [services] = useState<AppContainer>(() => container ?? createContainer());
  const [books, setBooks] = useState<Book[]>([]);
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [bookTitleDraft, setBookTitleDraft] = useState('');
  const [titleDraft, setTitleDraft] = useState('');
  const [contentDraft, setContentDraft] = useState('');
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const activeChapterRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const loaded = await services.listBooks.execute();
        if (cancelled) return;
        setBooks(loaded);
        const first = loaded[0];
        if (first) {
          setActiveBookId(first.id);
          setBookTitleDraft(first.title);
          const firstChapter = orderedChapters(first)[0] ?? null;
          activeChapterRef.current = firstChapter?.id ?? null;
          setActiveChapterId(firstChapter?.id ?? null);
          setTitleDraft(firstChapter?.title ?? '');
          setContentDraft(firstChapter?.content ?? '');
        }
      } catch (error) {
        if (!cancelled) setNotice(describeError(error));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [services]);

  const activeBook = useMemo(
    () => books.find((book) => book.id === activeBookId) ?? null,
    [books, activeBookId],
  );
  const chapters = useMemo(() => (activeBook ? orderedChapters(activeBook) : []), [activeBook]);
  const activeChapter = useMemo(
    () => chapters.find((chapter) => chapter.id === activeChapterId) ?? null,
    [chapters, activeChapterId],
  );

  const chapterWords = useMemo(() => countWords(contentDraft), [contentDraft]);
  const bookWords = useMemo(
    () =>
      chapters.reduce(
        (total, chapter) =>
          total + countWords(chapter.id === activeChapterId ? contentDraft : chapter.content),
        0,
      ),
    [chapters, activeChapterId, contentDraft],
  );

  /**
   * Inserts or replaces a saved book and keeps the library ordered by activity.
   *
   * @param updated - Book returned by a use case.
   */
  function applyBook(updated: Book): void {
    setBooks((previous) => {
      const exists = previous.some((book) => book.id === updated.id);
      const merged = exists
        ? previous.map((book) => (book.id === updated.id ? updated : book))
        : [updated, ...previous];
      return [...merged].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    });
  }

  /**
   * Opens a chapter in the editor and resets the local drafts to its content.
   *
   * @param chapter - Chapter to edit, or `null` to clear the editor.
   */
  function openChapter(chapter: Chapter | null): void {
    activeChapterRef.current = chapter?.id ?? null;
    setActiveChapterId(chapter?.id ?? null);
    setTitleDraft(chapter?.title ?? '');
    setContentDraft(chapter?.content ?? '');
    setSaveState('idle');
  }

  /**
   * Activates a book and opens its first chapter.
   *
   * @param book - Book chosen from the library.
   */
  function selectBook(book: Book): void {
    setNotice(null);
    setActiveBookId(book.id);
    setBookTitleDraft(book.title);
    openChapter(orderedChapters(book)[0] ?? null);
  }

  /** Creates a blank book and opens it. */
  async function handleNewBook(): Promise<void> {
    try {
      setNotice(null);
      const book = await services.createBook.execute({});
      applyBook(book);
      setActiveBookId(book.id);
      setBookTitleDraft(book.title);
      openChapter(null);
    } catch (error) {
      setNotice(describeError(error));
    }
  }

  /** Appends a chapter to the active book and opens it. */
  async function handleAddChapter(): Promise<void> {
    if (!activeBook) return;
    try {
      setNotice(null);
      const result = await services.addChapter.execute({ bookId: activeBook.id });
      applyBook(result.book);
      openChapter(result.chapter);
    } catch (error) {
      setNotice(describeError(error));
    }
  }

  /**
   * Queues a chapter save so rapid edits are written in order.
   *
   * @param bookId - Book that owns the chapter.
   * @param chapterId - Chapter being edited.
   * @param patch - Latest title and content.
   * @param patch.title - New chapter title when the author renamed the chapter.
   * @param patch.content - Latest chapter prose to persist.
   */
  function persistChapter(
    bookId: string,
    chapterId: string,
    patch: { title?: string; content?: string },
  ): void {
    setSaveState('saving');
    saveQueue.current = saveQueue.current.then(async () => {
      try {
        const updated = await services.saveChapter.execute({ bookId, chapterId, ...patch });
        applyBook(updated);
        if (activeChapterRef.current === chapterId) setSaveState('saved');
      } catch (error) {
        setNotice(describeError(error));
        setSaveState('idle');
      }
    });
  }

  /**
   * Handles chapter title edits and saves non-blank titles.
   *
   * @param value - New title text.
   */
  function handleChapterTitleChange(value: string): void {
    setTitleDraft(value);
    if (!activeBook || !activeChapter) return;
    if (value.trim().length === 0) return;
    persistChapter(activeBook.id, activeChapter.id, { title: value, content: contentDraft });
  }

  /**
   * Handles prose edits and saves on every change.
   *
   * @param value - New chapter text.
   */
  function handleContentChange(value: string): void {
    setContentDraft(value);
    if (!activeBook || !activeChapter) return;
    persistChapter(activeBook.id, activeChapter.id, {
      title: titleDraft.trim() || activeChapter.title,
      content: value,
    });
  }

  /** Commits the book title when the author leaves the field. */
  async function handleBookTitleCommit(): Promise<void> {
    if (!activeBook) return;
    const trimmed = bookTitleDraft.trim();
    if (!trimmed) {
      setBookTitleDraft(activeBook.title);
      return;
    }
    if (trimmed === activeBook.title) return;
    try {
      setNotice(null);
      const updated = await services.updateBookDetails.execute({
        bookId: activeBook.id,
        title: trimmed,
      });
      applyBook(updated);
      setBookTitleDraft(updated.title);
    } catch (error) {
      setNotice(describeError(error));
    }
  }

  /** Renders the active book as Markdown and opens the export dialog. */
  async function handleExport(): Promise<void> {
    if (!activeBook) return;
    try {
      setNotice(null);
      const result = await services.exportBook.execute({
        bookId: activeBook.id,
        format: 'markdown',
      });
      setExportResult(result);
    } catch (error) {
      setNotice(describeError(error));
    }
  }

  /** Copies the rendered manuscript to the clipboard. */
  async function handleCopy(): Promise<void> {
    if (!exportResult) return;
    try {
      await navigator.clipboard.writeText(exportResult.content);
      setNotice('Manuscript copied to the clipboard.');
    } catch {
      setNotice('Clipboard access is blocked. Select the text and copy it manually.');
    }
  }

  /** Downloads the rendered manuscript as a file in the web preview. */
  function handleDownload(): void {
    if (!exportResult) return;
    try {
      const blob = new Blob([exportResult.content], { type: exportResult.mimeType });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = exportResult.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setNotice(`Downloaded ${exportResult.filename}.`);
    } catch {
      setNotice(
        'This preview cannot save files. Use Copy to move the manuscript into your editor.',
      );
    }
  }

  return (
    <div className="ac-app">
      <header className="ac-topbar">
        <div className="ac-brand">
          <span className="ac-brand__mark" aria-hidden="true">
            <Feather size={18} weight="light" />
          </span>
          <span className="ac-brand__name">AuthorCraft</span>
        </div>
        {activeBook ? (
          <input
            className="ac-book-title"
            aria-label="Book title"
            value={bookTitleDraft}
            onChange={(event) => setBookTitleDraft(event.target.value)}
            onBlur={() => void handleBookTitleCommit()}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
            placeholder="Book title"
          />
        ) : (
          <span className="ac-book-title ac-book-title--placeholder">No book open</span>
        )}
        <div className="ac-topbar__actions">
          {activeBook ? (
            <Button
              variant="primary"
              icon={<Export size={16} weight="light" />}
              onClick={() => void handleExport()}
            >
              Export
            </Button>
          ) : null}
        </div>
      </header>

      {notice ? (
        <div className="ac-notice" role="status">
          <span>{notice}</span>
          <button
            type="button"
            className="ac-notice__close"
            aria-label="Dismiss message"
            onClick={() => setNotice(null)}
          >
            <X size={14} weight="light" />
          </button>
        </div>
      ) : null}

      <div className="ac-workspace">
        <aside className="ac-sidebar" aria-label="Library and outline">
          <section className="ac-sidebar__section">
            <div className="ac-sidebar__header">
              <h2>Library</h2>
              <Button
                variant="ghost"
                icon={<Plus size={14} weight="light" />}
                onClick={() => void handleNewBook()}
                disabled={loading}
              >
                New book
              </Button>
            </div>
            {books.length === 0 && !loading ? (
              <p className="ac-sidebar__hint">No books yet. Start your first one.</p>
            ) : (
              <ul className="ac-list">
                {books.map((book) => {
                  const isActive = book.id === activeBookId;
                  return (
                    <li key={book.id}>
                      <button
                        type="button"
                        className={`ac-book-item${isActive ? ' is-active' : ''}`}
                        aria-current={isActive ? 'true' : undefined}
                        onClick={() => selectBook(book)}
                      >
                        <span className="ac-book-item__title">{book.title}</span>
                        <span className="ac-book-item__meta">
                          {book.chapters.length}{' '}
                          {book.chapters.length === 1 ? 'chapter' : 'chapters'}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="ac-sidebar__section ac-sidebar__section--outline">
            <div className="ac-sidebar__header">
              <h2>Outline</h2>
              {activeBook ? (
                <Button
                  variant="ghost"
                  icon={<Plus size={14} weight="light" />}
                  onClick={() => void handleAddChapter()}
                >
                  Add chapter
                </Button>
              ) : null}
            </div>
            {!activeBook ? (
              <p className="ac-sidebar__hint">Create or open a book to plan chapters.</p>
            ) : chapters.length === 0 ? (
              <p className="ac-sidebar__hint">No chapters yet. Add the first one.</p>
            ) : (
              <ol className="ac-list ac-list--outline">
                {chapters.map((chapter, index) => {
                  const isActive = chapter.id === activeChapterId;
                  return (
                    <li key={chapter.id}>
                      <button
                        type="button"
                        className={`ac-chapter-item${isActive ? ' is-active' : ''}`}
                        aria-current={isActive ? 'true' : undefined}
                        onClick={() => openChapter(chapter)}
                      >
                        <span className="ac-chapter-item__index">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="ac-chapter-item__title">{chapter.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </aside>

        <main className="ac-editor-pane">
          {activeBook && activeChapter ? (
            <div className="ac-editor">
              <p className="ac-editor__eyebrow">{activeBook.title}</p>
              <input
                className="ac-chapter-title"
                aria-label="Chapter title"
                value={titleDraft}
                onChange={(event) => handleChapterTitleChange(event.target.value)}
                onBlur={() => {
                  if (!titleDraft.trim()) setTitleDraft(activeChapter.title);
                }}
                placeholder="Chapter title"
              />
              <textarea
                className="ac-prose"
                aria-label="Chapter text"
                value={contentDraft}
                onChange={(event) => handleContentChange(event.target.value)}
                placeholder="Start writing. Every change saves to this device."
                spellCheck
              />
            </div>
          ) : activeBook ? (
            <EmptyState
              icon={<BookOpenText size={32} weight="light" />}
              title="Start the first chapter"
              description="Add a chapter to your outline, then write here. Everything saves on this device."
              action={
                <Button
                  variant="primary"
                  icon={<Plus size={16} weight="light" />}
                  onClick={() => void handleAddChapter()}
                >
                  Add chapter
                </Button>
              }
            />
          ) : !loading ? (
            <EmptyState
              icon={<BookOpenText size={32} weight="light" />}
              title="Write your next book"
              description="Create a book project to plan chapters, draft in a focused editor, and export a clean manuscript."
              action={
                <Button
                  variant="primary"
                  icon={<Plus size={16} weight="light" />}
                  onClick={() => void handleNewBook()}
                >
                  New book
                </Button>
              }
            />
          ) : null}
        </main>

        <aside className="ac-assistant" aria-label="Assistant">
          <div className="ac-assistant__header">
            <h2>Assistant</h2>
            <span className="ac-pill">v0.2</span>
          </div>
          <EmptyState
            tone="compact"
            icon={<Sparkle size={24} weight="light" />}
            title="AI help arrives in v0.2"
            description="Connect your own provider to draft scenes, revise passages, and build outlines. API keys will stay on this device."
          />
        </aside>
      </div>

      <footer className="ac-statusbar">
        <span>
          {activeChapter
            ? `${chapterWords} ${chapterWords === 1 ? 'word' : 'words'} in chapter`
            : 'No chapter open'}
        </span>
        <span>
          {activeBook ? `${bookWords} ${bookWords === 1 ? 'word' : 'words'} in book` : ''}
        </span>
        <span className="ac-statusbar__save" aria-live="polite">
          {saveState === 'saving' ? 'Saving' : saveState === 'saved' ? 'Saved to this device' : ''}
        </span>
      </footer>

      {exportResult ? (
        <div className="ac-dialog-backdrop" role="presentation">
          <div
            className="ac-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-title"
            onKeyDown={(event) => {
              if (event.key === 'Escape') setExportResult(null);
            }}
          >
            <div className="ac-dialog__header">
              <h2 id="export-title">Export manuscript</h2>
              <button
                type="button"
                className="ac-iconbutton"
                aria-label="Close export"
                onClick={() => setExportResult(null)}
              >
                <X size={16} weight="light" />
              </button>
            </div>
            <p className="ac-dialog__hint">Markdown file: {exportResult.filename}</p>
            <pre className="ac-dialog__preview" tabIndex={0}>
              {exportResult.content}
            </pre>
            <div className="ac-dialog__actions">
              <Button variant="ghost" onClick={() => setExportResult(null)}>
                Close
              </Button>
              <Button
                variant="secondary"
                icon={<Download size={16} weight="light" />}
                onClick={handleDownload}
              >
                Download .md
              </Button>
              <Button variant="primary" onClick={() => void handleCopy()}>
                Copy markdown
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
