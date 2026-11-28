import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const order = vi.fn();
vi.mock('../../lib/supabase', () => ({
  getSupabaseAdmin: () => {
    const q: Record<string, unknown> = {};
    q.from = () => q;
    q.select = () => q;
    q.eq = () => q;
    q.lte = () => q;
    q.is = () => q;
    q.order = order;
    return q;
  },
}));

import { getPublishedPostList, __resetBlogListForTest } from '../../lib/blogList';

const rowsA = [{ id: 'a' }];
const rowsB = [{ id: 'b' }];

describe('getPublishedPostList', () => {
  beforeEach(() => {
    __resetBlogListForTest();
    order.mockReset();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it('waits for the database on the first call', async () => {
    order.mockResolvedValueOnce({ data: rowsA, error: null });
    expect(await getPublishedPostList()).toEqual(rowsA);
    expect(order).toHaveBeenCalledTimes(1);
  });

  it('serves from memory within the TTL', async () => {
    order.mockResolvedValueOnce({ data: rowsA, error: null });
    await getPublishedPostList();
    vi.advanceTimersByTime(60_000);
    expect(await getPublishedPostList()).toEqual(rowsA);
    expect(order).toHaveBeenCalledTimes(1);
  });

  it('serves the stale list after the TTL and refreshes once in the background', async () => {
    order.mockResolvedValueOnce({ data: rowsA, error: null });
    await getPublishedPostList();
    vi.advanceTimersByTime(121_000);

    let resolve!: (v: unknown) => void;
    order.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    expect(await getPublishedPostList()).toEqual(rowsA);
    expect(await getPublishedPostList()).toEqual(rowsA);
    expect(order).toHaveBeenCalledTimes(2);

    resolve({ data: rowsB, error: null });
    await vi.runAllTimersAsync();
    expect(await getPublishedPostList()).toEqual(rowsB);
  });

  it('returns null when the first read fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    order.mockResolvedValueOnce({ data: null, error: { message: 'down' } });
    expect(await getPublishedPostList()).toBeNull();
  });
});
