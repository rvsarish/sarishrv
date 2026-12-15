import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { pickQuoteIndex, useReducedMotion } from './hooks';

describe('useReducedMotion', () => {
  it('returns false when the user has no reduced-motion preference', () => {
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
  });
});

// The footer quote is chosen at random on every visit, so the picker is the
// only place that can guarantee the "never the same twice in a row" rule.

describe('sign-off quote picker', () => {
  it('maps a random draw to the pool', () => {
    expect(pickQuoteIndex(5, null, () => 0)).toBe(0);
    expect(pickQuoteIndex(5, null, () => 0.999)).toBe(4);
    // A draw that lands exactly on the boundary must stay inside the pool.
    expect(pickQuoteIndex(5, null, () => 1)).toBe(4);
  });

  it('steps past the quote that was shown last', () => {
    // Same draw as before: without the rule this would repeat index 2.
    const next = pickQuoteIndex(5, 2, () => 0.4);
    expect(next).not.toBe(2);
    expect(next).toBeGreaterThanOrEqual(0);
    expect(next).toBeLessThan(5);
  });

  it('always returns a valid index when avoiding a repeat', () => {
    for (const previous of [0, 1, 2, 3, 4, 5, 6]) {
      for (const draw of [0, 0.15, 0.5, 0.75, 0.999, 1]) {
        const index = pickQuoteIndex(7, previous, () => draw);
        expect(index).toBeGreaterThanOrEqual(0);
        expect(index).toBeLessThan(7);
        if (previous < 7) expect(index).not.toBe(previous);
      }
    }
  });

  it('tolerates a one-quote pool and an empty pool', () => {
    expect(pickQuoteIndex(1, 0, () => 0.9)).toBe(0);
    expect(pickQuoteIndex(0, null, () => 0.9)).toBe(0);
  });
});
