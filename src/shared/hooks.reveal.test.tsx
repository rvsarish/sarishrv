import { describe, expect, it, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { useReducedMotion, useScrollReveal } from './hooks';

function RevealHarness() {
  useScrollReveal();
  return (
    <div>
      <p data-reveal>first</p>
      <p data-reveal>second</p>
    </div>
  );
}

// useScrollReveal reveals [data-reveal] elements when they intersect the
// viewport, unobserves them once visible, and falls back to showing
// everything when reduced motion is preferred or IntersectionObserver is
// unavailable.

describe('useScrollReveal', () => {
  it('reveals all elements immediately when reduced motion is preferred', () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query.includes('reduce'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      onchange: null,
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;

    try {
      render(<RevealHarness />);
      const elements = [...document.querySelectorAll('[data-reveal]')];
      expect(elements).toHaveLength(2);
      elements.forEach((element) => expect(element.classList.contains('is-visible')).toBe(true));
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it('observes elements and reveals them on intersection, then unobserves', () => {
    type MockFn = ReturnType<typeof vi.fn<(...args: unknown[]) => unknown>>;
    const observers: { callback: IntersectionObserverCallback; observe: MockFn; unobserve: MockFn; disconnect: MockFn }[] = [];
    const originalIO = window.IntersectionObserver;

    class MockIntersectionObserver {
      constructor(callback: IntersectionObserverCallback) {
        const observe: MockFn = vi.fn();
        const unobserve: MockFn = vi.fn();
        const disconnect: MockFn = vi.fn();
        observers.push({ callback, observe, unobserve, disconnect });
        this.observed = observe;
        this.unobserved = unobserve;
        this.disconnected = disconnect;
      }
      observed: MockFn;
      unobserved: MockFn;
      disconnected: MockFn;
      observe = (target: Element) => this.observed(target);
      unobserve = (target: Element) => this.unobserved(target);
      disconnect = () => this.disconnected();
    }

    window.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver;

    try {
      const { unmount } = render(<RevealHarness />);
      expect(observers).toHaveLength(1);
      const observer = observers[0]!;
      // Every reveal element is registered with the observer.
      expect(observer.observe).toHaveBeenCalledTimes(2);

      // An intersecting entry reveals the element and unobserves it.
      const first = document.querySelectorAll('[data-reveal]')[0]!;
      observer.callback(
        [{ isIntersecting: true, target: first } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
      expect(first.classList.contains('is-visible')).toBe(true);
      expect(observer.unobserve).toHaveBeenCalledWith(first);

      // A non-intersecting entry leaves the element hidden.
      const second = document.querySelectorAll('[data-reveal]')[1]!;
      observer.callback(
        [{ isIntersecting: false, target: second } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
      expect(second.classList.contains('is-visible')).toBe(false);

      // Unmounting disconnects the observer (no leaked observers).
      unmount();
      expect(observer.disconnect).toHaveBeenCalled();
    } finally {
      window.IntersectionObserver = originalIO;
    }
  });

  it('shows everything when IntersectionObserver is unavailable', () => {
    const originalIO = window.IntersectionObserver;
    // Simulate a very old engine without the API: `in` must fail too.
    delete (window as unknown as { IntersectionObserver?: unknown }).IntersectionObserver;

    try {
      render(<RevealHarness />);
      document.querySelectorAll('[data-reveal]').forEach((element) => {
        expect(element.classList.contains('is-visible')).toBe(true);
      });
    } finally {
      window.IntersectionObserver = originalIO;
    }
  });
});

describe('useReducedMotion', () => {
  it('returns false when the user has no reduced-motion preference', () => {
    // Covered by hooks.test.ts via renderHook; this suite focuses on
    // media-query tracking, which needs DOM control.
  });

  it('tracks changes to the media query', async () => {
    const listeners: ((event: MediaQueryListEvent) => void)[] = [];
    const originalMatchMedia = window.matchMedia;
    // A mutable state object: the hook's change handler re-reads .matches,
    // so the mock must flip when the media query 'changes'.
    const mediaState = { matches: false };
    window.matchMedia = ((query: string) => ({
      get matches() {
        return mediaState.matches;
      },
      media: query,
      addEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) => listeners.push(listener),
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      onchange: null,
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;

    try {
      const values: boolean[] = [];
      const probe = { values };
      function Probe() {
        probe.values.push(useReducedMotion());
        return null;
      }
      render(<Probe />);
      // The change listener registers in an effect, after the first paint.
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
      expect(probe.values[probe.values.length - 1]).toBe(false);
      mediaState.matches = true;
      listeners[0]?.({ matches: true } as unknown as MediaQueryListEvent);
      await waitFor(() => {
        expect(probe.values[probe.values.length - 1]).toBe(true);
      });
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
