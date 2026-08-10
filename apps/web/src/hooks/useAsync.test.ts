import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { useAsync } from './useAsync';

describe('useAsync', () => {
  it('starts in the loading state', () => {
    const { result } = renderHook(() => useAsync(() => Promise.resolve('data'), []));
    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('returns data when the promise resolves', async () => {
    const { result } = renderHook(() => useAsync(() => Promise.resolve('hello'), []));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toBe('hello');
    expect(result.current.error).toBeNull();
  });

  it('returns an error when the promise rejects', async () => {
    const { result } = renderHook(() =>
      useAsync(() => Promise.reject(new Error('boom')), []),
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toBeNull();
    expect(result.current.error?.message).toBe('boom');
  });

  it('re-runs the loader when the dependency changes', async () => {
    const loader = vi.fn((id: number) => Promise.resolve(`item-${id}`));

    const { result, rerender } = renderHook(({ id }) => useAsync(() => loader(id), [id]), {
      initialProps: { id: 1 },
    });

    await waitFor(() => expect(result.current.data).toBe('item-1'));

    await act(async () => rerender({ id: 2 }));

    await waitFor(() => expect(result.current.data).toBe('item-2'));
    expect(loader).toHaveBeenCalledTimes(2);
  });
});