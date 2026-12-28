import { describe, expect, it, vi } from 'vitest';
import { OpenAiCompatibleProvider } from '../../../src/infra/ai/openai-compatible-provider';
import type { AiCompletionRequest } from '../../../src/ports/ai-provider';

interface FakeResponse {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}

function response(body: unknown, ok = true, status = 200): FakeResponse {
  return { ok, status, json: async () => body };
}

function makeFetch(impl: (url: string, init: RequestInit) => FakeResponse | Promise<FakeResponse>) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
    impl(String(input), init ?? {}),
  ) as unknown as typeof fetch & {
    mock: { calls: Array<[string, RequestInit]> };
  };
}

const request: AiCompletionRequest = {
  messages: [
    { role: 'system', content: 'You are an editor.' },
    { role: 'user', content: 'Continue the chapter.' },
  ],
};

describe('OpenAiCompatibleProvider', () => {
  it('posts a chat completion request and returns normalized output', async () => {
    const fetchImpl = makeFetch(() =>
      response({ model: 'gpt-4o-mini-2026', choices: [{ message: { content: '  Hello  ' } }] }),
    );
    const provider = new OpenAiCompatibleProvider({
      baseUrl: 'https://api.example.com/v1/',
      model: 'gpt-4o-mini',
      apiKey: 'sk-test',
      providerId: 'openai',
      fetchImpl,
    });
    const result = await provider.complete({ ...request, temperature: 0.4, maxTokens: 256 });
    expect(result).toEqual({ text: 'Hello', model: 'gpt-4o-mini-2026', provider: 'openai' });
    expect(fetchImpl.mock.calls).toHaveLength(1);
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe('https://api.example.com/v1/chat/completions');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({
      'Content-Type': 'application/json',
      Authorization: 'Bearer sk-test',
    });
    expect(JSON.parse(String(init.body))).toEqual({
      model: 'gpt-4o-mini',
      messages: request.messages,
      temperature: 0.4,
      max_tokens: 256,
    });
  });

  it('omits the auth header and optional settings when absent', async () => {
    const fetchImpl = makeFetch(() => response({ choices: [{ message: { content: 'Local' } }] }));
    const provider = new OpenAiCompatibleProvider({
      baseUrl: 'http://localhost:11434/v1',
      model: 'llama3',
      fetchImpl,
    });
    const result = await provider.complete({ ...request, model: 'override-model' });
    expect(result).toEqual({
      text: 'Local',
      model: 'override-model',
      provider: 'openai-compatible',
    });
    const [, init] = fetchImpl.mock.calls[0]!;
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(String(init.body))).toEqual({
      model: 'override-model',
      messages: request.messages,
    });
  });

  it('throws a readable error when the provider rejects the request', async () => {
    const fetchImpl = makeFetch(() => response({ error: 'unauthorized' }, false, 401));
    const provider = new OpenAiCompatibleProvider({
      baseUrl: 'https://api.example.com/v1',
      model: 'model',
      fetchImpl,
    });
    await expect(provider.complete(request)).rejects.toThrow(
      'The AI provider rejected the request (HTTP 401). Check the provider settings and try again.',
    );
  });

  it('throws a readable error when the response has no text', async () => {
    const fetchImpl = makeFetch(() => response({ choices: [{ message: { content: '   ' } }] }));
    const provider = new OpenAiCompatibleProvider({
      baseUrl: 'https://api.example.com/v1',
      model: 'model',
      fetchImpl,
    });
    await expect(provider.complete(request)).rejects.toThrow(
      'The AI provider returned an empty response. Try again or switch to another model.',
    );
  });
});
