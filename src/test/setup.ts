import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Vitest runs without globals: true, so @testing-library/react cannot register
// its automatic cleanup; do it explicitly to keep the DOM isolated per test.
afterEach(cleanup);

// jsdom does not implement matchMedia; provide a benign default so components
// that probe user preferences can mount. Individual tests may override it.
// (Node-environment suites, e.g. the build-integration tests, have no window.)
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  window.matchMedia = (query: string): MediaQueryList =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}

// jsdom does not implement canvas 2D. Without this, calling getContext('2d')
// logs "Not implemented: HTMLCanvasElement's getContext()" and returns null,
// so components with real drawing code fall into their fallback path. Provide
// a benign no-op context; tests may still spy to assert on specific calls.
if (typeof HTMLCanvasElement !== 'undefined' && !('__stubbed' in HTMLCanvasElement.prototype)) {
  const noopContext = new Proxy(
    {},
    {
      get: () => () => undefined,
      set: () => true,
    },
  );
  Object.defineProperty(HTMLCanvasElement.prototype, '__stubbed', { value: true });
  HTMLCanvasElement.prototype.getContext = function getContext(type: string) {
    return type === '2d' ? (noopContext as unknown as CanvasRenderingContext2D) : null;
  } as unknown as HTMLCanvasElement['getContext'];
}

// jsdom does not implement ResizeObserver; stub it so any component that
// observes element sizing does not crash the test environment.
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver;
}
