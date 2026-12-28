import { expect, test } from '@playwright/test';

test('creates a book, writes a chapter, and exports Markdown', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Write your next book')).toBeVisible();

  await page.getByRole('button', { name: 'New book' }).last().click();
  const bookTitle = page.getByLabel('Book title');
  await expect(bookTitle).toHaveValue('Untitled book');
  await bookTitle.fill('The Quiet Launch');
  await bookTitle.press('Enter');

  await page.getByRole('button', { name: 'Add chapter' }).last().click();
  const chapterTitle = page.getByLabel('Chapter title');
  await chapterTitle.fill('Opening');
  await page.getByLabel('Chapter text').fill('Every book begins with one steady sentence.');
  await expect(page.getByText('7 words in chapter')).toBeVisible();
  await expect(page.getByText('Saved to this device')).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Book title')).toHaveValue('The Quiet Launch');
  await expect(page.getByLabel('Chapter title')).toHaveValue('Opening');
  await expect(page.getByLabel('Chapter text')).toHaveValue(
    'Every book begins with one steady sentence.',
  );

  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Export manuscript' });
  await expect(dialog.getByText('Markdown file: the-quiet-launch.md')).toBeVisible();
  await expect(dialog.locator('pre')).toContainText('# The Quiet Launch');
  await expect(dialog.locator('pre')).toContainText('## Opening');
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(dialog).toBeHidden();
});
