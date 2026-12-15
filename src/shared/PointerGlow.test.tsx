import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PointerGlow from './PointerGlow';

// jsdom has no 2D canvas. A no-op context lets the component run its real
// mount path; animation behavior itself is exercised through requestAnimationFrame.
function mockContext() {
  const context = new Proxy(
    {},
    {
      get: () => () => undefined,
      set: () => true,
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => context as unknown as CanvasRenderingContext2D,
  );
}

function stubMatchMedia({ reducedMotion = false, finePointer = true }) {
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: query.includes('reduce') ? reducedMotion : finePointer,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }) as unknown as MediaQueryList,
  );
}

beforeEach(() => {
  mockContext();
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1);
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.className = '';
});

describe('PointerGlow', () => {
  it('renders a decorative canvas and hides the native cursor for fine pointers', () => {
    stubMatchMedia({});
    const { container, unmount } = render(<PointerGlow />);

    const canvas = container.querySelector('canvas');
    expect(canvas).toHaveAttribute('aria-hidden', 'true');
    expect(canvas).toHaveClass('pointer-glow');
    expect(document.body).toHaveClass('pointer-glow-active');

    unmount();
    expect(document.body).not.toHaveClass('pointer-glow-active');
  });

  it('stays inert for reduced-motion users and restores the native cursor', () => {
    stubMatchMedia({ reducedMotion: true });
    const { unmount } = render(<PointerGlow />);

    expect(document.body).not.toHaveClass('pointer-glow-active');
    expect(window.requestAnimationFrame).not.toHaveBeenCalled();

    unmount();
    expect(document.body).not.toHaveClass('pointer-glow-active');
  });

  it('stays inert for coarse (touch) pointers', () => {
    stubMatchMedia({ finePointer: false });
    render(<PointerGlow />);

    expect(document.body).not.toHaveClass('pointer-glow-active');
    expect(window.requestAnimationFrame).not.toHaveBeenCalled();
  });

  it('starts a frame loop only after a pointer event, not on mount', () => {
    stubMatchMedia({});
    render(<PointerGlow />);

    expect(window.requestAnimationFrame).not.toHaveBeenCalled();

    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 40, clientY: 60 }));
    expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1);
  });
});
