import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PrincipleCompass from './PrincipleCompass';

function mockCanvas() {
  const context = new Proxy({}, {
    get: () => () => undefined,
    set: () => true,
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => context as unknown as CanvasRenderingContext2D,
  );

  const frames = new Map<number, FrameRequestCallback>();
  let id = 0;
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    id += 1;
    frames.set(id, callback);
    return id;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((frameId) => {
    frames.delete(frameId);
  });

  const flushFrame = (time: number) => {
    const current = [...frames.values()];
    frames.clear();
    current.forEach((callback) => callback(time));
  };

  let observer: IntersectionObserverCallback = () => undefined;
  const intersectionObserver = {} as IntersectionObserver;
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: IntersectionObserverCallback) {
      observer = callback;
    }
    observe() {}
    disconnect() {}
  });

  return {
    frames,
    flushFrame,
    setInView: (inView: boolean) => observer(
      [{ isIntersecting: inView } as IntersectionObserverEntry],
      intersectionObserver,
    ),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('PrincipleCompass', () => {
  it('derives its accessible label from editable principles', async () => {
    const { siteContent } = await import('../data/data');
    const { getByRole } = render(
      <PrincipleCompass rotation={{ current: { x: 0, y: 0 } }} pulse={0} reducedMotion />,
    );
    const label = getByRole('img').getAttribute('aria-label') ?? '';
    expect(label).toContain(siteContent.hero.compass.canvasDescription);
    expect(label).toContain(siteContent.principles.map(({ label: name }) => name.toLowerCase()).join(', '));
  });
  it('reads the selected principle directly from the same index used by Hero', () => {
    const { getByRole } = render(
      <PrincipleCompass rotation={{ current: { x: 0, y: 0 } }} pulse={0} activeIndex={2} reducedMotion />,
    );
    expect(getByRole('img')).toHaveAccessibleName(/current principle: build, ship the smallest fix/i);
  });

  it('keeps exactly one animation loop active and parks it offscreen', () => {
    const rotation = { current: { x: 0, y: 0 } };
    const { frames, flushFrame, setInView } = mockCanvas();
    const { unmount } = render(
      <PrincipleCompass rotation={rotation} pulse={0} reducedMotion={false} />,
    );

    // The observer reports the initial intersection state, which starts the loop.
    expect(frames.size).toBe(0);
    setInView(true);
    expect(frames.size).toBe(1);
    flushFrame(16);
    expect(frames.size).toBe(1);
    setInView(false);
    expect(frames.size).toBe(0);
    setInView(true);
    expect(frames.size).toBe(1);
    unmount();
    expect(frames.size).toBe(0);
  });

  it('draws a static frame without requesting animation when reduced motion is enabled', () => {
    const rotation = { current: { x: 0, y: 0 } };
    const { frames } = mockCanvas();
    render(<PrincipleCompass rotation={rotation} pulse={0} reducedMotion />);
    expect(frames.size).toBe(0);
  });
});
