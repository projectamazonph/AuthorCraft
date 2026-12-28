/**
 * Domain-level errors. These describe broken business rules, not transport or
 * infrastructure failures.
 */
export class DomainError extends Error {
  readonly code: string;

  /**
   * Creates a domain error with a stable machine-readable code.
   *
   * @param code - Stable identifier such as `BOOK_TITLE_REQUIRED`.
   * @param message - Human-readable explanation safe to show to the author.
   */
  constructor(code: string, message: string) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}
