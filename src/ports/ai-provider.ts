/** Role of a message sent to a language model. */
export type AiRole = 'system' | 'user' | 'assistant';

/** A single chat message in an AI completion request. */
export interface AiMessage {
  readonly role: AiRole;
  readonly content: string;
}

/** Provider-agnostic request for a single chat completion. */
export interface AiCompletionRequest {
  readonly messages: readonly AiMessage[];
  readonly model?: string;
  readonly temperature?: number;
  readonly maxTokens?: number;
}

/** Normalized response from an AI provider. */
export interface AiCompletion {
  readonly text: string;
  readonly model: string;
  readonly provider: string;
}

/**
 * Capability boundary for AI text generation. Adapters translate this shape
 * to and from a specific provider API.
 */
export interface AiProvider {
  /** Stable provider identifier such as `openai-compatible` or `ollama`. */
  readonly id: string;

  /**
   * Requests one chat completion.
   *
   * @param request - Messages and generation settings.
   * @returns The generated text and provider metadata.
   */
  complete(request: AiCompletionRequest): Promise<AiCompletion>;
}
