// src/lib/errors.ts

export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public userMessage: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number,
  baseDelayMs: number = 1000,
): Promise<T> {
  let lastError: Error | undefined;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxRetries - 1) {
        await new Promise((r) => setTimeout(r, baseDelayMs * Math.pow(2, attempt)));
      }
    }
  }
  throw lastError;
}

export function geminiError(): AppError {
  return new AppError(
    'Gemini API request failed after retries',
    'GEMINI_UNAVAILABLE',
    'Our AI service is temporarily unavailable. Please try again in a moment.',
  );
}

export function chromaError(): AppError {
  return new AppError(
    'ChromaDB connection failed',
    'CHROMA_UNAVAILABLE',
    'The knowledge base is temporarily unavailable. Please try again later.',
  );
}

export function timeoutError(): AppError {
  return new AppError(
    'Request timed out after 60s',
    'TIMEOUT',
    'The request took too long. Please try a simpler question.',
  );
}
