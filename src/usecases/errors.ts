/**
 * Errors raised when an operation cannot be completed because a requested
 * resource is missing or a capability is not available.
 */
export class UseCaseError extends Error {
  readonly code: string;

  /**
   * Creates a use-case error with a stable machine-readable code.
   *
   * @param code - Stable identifier such as `BOOK_NOT_FOUND`.
   * @param message - Human-readable explanation safe to show to the author.
   */
  constructor(code: string, message: string) {
    super(message);
    this.name = 'UseCaseError';
    this.code = code;
  }
}
