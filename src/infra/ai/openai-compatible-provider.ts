import type { AiCompletion, AiCompletionRequest, AiProvider } from '../../ports/ai-provider';

/** Configuration for an OpenAI-compatible chat completions endpoint. */
export interface OpenAiCompatibleConfig {
  /** Base URL such as `https://api.openai.com/v1` or `http://localhost:11434/v1`. */
  baseUrl: string;
  /** Model identifier sent with each request. */
  model: string;
  /** Optional bearer token. Omit for local providers such as Ollama. */
  apiKey?: string;
  /** Provider id reported in completions. Defaults to `openai-compatible`. */
  providerId?: string;
  /** Fetch implementation, injectable for tests. */
  fetchImpl?: typeof fetch;
}

/** Shape of the chat completions response fields AuthorCraft reads. */
interface ChatCompletionResponse {
  model?: string;
  choices?: Array<{ message?: { content?: string | null } }>;
}

/**
 * Adapter for OpenAI-compatible `/chat/completions` APIs. Works with OpenAI,
 * OpenRouter, Ollama, and most hosted gateways.
 */
export class OpenAiCompatibleProvider implements AiProvider {
  readonly id: string;
  private readonly baseUrl: string;
  private readonly model: string;
  private readonly apiKey: string | undefined;
  private readonly fetchImpl: typeof fetch;

  /**
   * Creates the adapter.
   *
   * @param config - Endpoint, model, and optional credentials.
   */
  constructor(config: OpenAiCompatibleConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.model = config.model;
    this.apiKey = config.apiKey;
    this.id = config.providerId ?? 'openai-compatible';
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  /**
   * Sends one chat completion request and returns normalized output.
   *
   * @param request - Messages and optional generation settings.
   * @returns The generated text with provider metadata.
   * @throws {Error} When the endpoint fails or returns no text.
   */
  async complete(request: AiCompletionRequest): Promise<AiCompletion> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.apiKey) headers.Authorization = `Bearer ${this.apiKey}`;
    const response = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: request.model ?? this.model,
        messages: request.messages,
        ...(request.temperature === undefined ? {} : { temperature: request.temperature }),
        ...(request.maxTokens === undefined ? {} : { max_tokens: request.maxTokens }),
      }),
    });
    if (!response.ok) {
      throw new Error(
        `The AI provider rejected the request (HTTP ${response.status}). Check the provider settings and try again.`,
      );
    }
    const data = (await response.json()) as ChatCompletionResponse;
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error(
        'The AI provider returned an empty response. Try again or switch to another model.',
      );
    }
    return { text, model: data.model ?? request.model ?? this.model, provider: this.id };
  }
}
