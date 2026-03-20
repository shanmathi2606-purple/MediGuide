// __tests__/lib/errors.test.ts
import { describe, it, expect, vi } from 'vitest';
import { withRetry, AppError } from '@/lib/errors';

describe('withRetry', () => {
  it('returns result on first success', async () => {
    const fn = vi.fn().mockResolvedValue('ok');
    const result = await withRetry(fn, 3, 0);
    expect(result).toBe('ok');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('retries on failure and succeeds', async () => {
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValue('ok');
    const result = await withRetry(fn, 3, 0);
    expect(result).toBe('ok');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('throws after max retries', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('fail'));
    await expect(withRetry(fn, 3, 0)).rejects.toThrow('fail');
    expect(fn).toHaveBeenCalledTimes(3);
  });
});

describe('AppError', () => {
  it('creates error with code and user message', () => {
    const err = new AppError('Internal details', 'GEMINI_UNAVAILABLE', 'AI service is temporarily unavailable.');
    expect(err.message).toBe('Internal details');
    expect(err.code).toBe('GEMINI_UNAVAILABLE');
    expect(err.userMessage).toBe('AI service is temporarily unavailable.');
  });
});
