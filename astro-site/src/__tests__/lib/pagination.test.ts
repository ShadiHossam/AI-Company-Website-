import { describe, it, expect } from 'vitest';
import { pageWindow } from '../../lib/pagination';

describe('pageWindow', () => {
  it('returns a single page when there is nothing to paginate', () => {
    expect(pageWindow(1, 1)).toEqual([1]);
    expect(pageWindow(1, 0)).toEqual([1]);
  });

  it('lists every page when the series is short', () => {
    expect(pageWindow(1, 3)).toEqual([1, 2, 3]);
    expect(pageWindow(3, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('collapses both sides around a middle page', () => {
    expect(pageWindow(6, 13)).toEqual([1, 'gap', 5, 6, 7, 'gap', 13]);
  });

  it('collapses only the far side at the ends', () => {
    expect(pageWindow(1, 13)).toEqual([1, 2, 'gap', 13]);
    expect(pageWindow(13, 13)).toEqual([1, 'gap', 12, 13]);
  });

  it('shows a single hidden page instead of an ellipsis', () => {
    expect(pageWindow(4, 13)).toEqual([1, 2, 3, 4, 5, 'gap', 13]);
    expect(pageWindow(10, 13)).toEqual([1, 'gap', 9, 10, 11, 12, 13]);
  });
});
