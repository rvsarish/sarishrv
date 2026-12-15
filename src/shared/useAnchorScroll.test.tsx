import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  anchorDestination,
  cancelAnchorScroll,
  scrollToAnchor,
  useAnchorScroll,
} from './useAnchorScroll';

// jsdom has no layout engine, so scroll geometry and the animation clock are
// supplied here. Everything below asserts the contract that actually broke in
// the browser: a jump must land on the section's first content, not its
// padded border-box, and it must absorb the page growing mid-flight.

interface Geometry {
  scrollTop?: number;
  viewport?: number;
  pageHeight?: number;
  headerHeight?: number;
  paddingTop?: string;
}

/** Nodes created by a test are appended to `body`, which cleanup() ignores. */
const created: Element[] = [];

const originals = {
  scrollY: Object.getOwnPropertyDescriptor(window, 'scrollY'),
  innerHeight: Object.getOwnPropertyDescriptor(window, 'innerHeight'),
  scrollTo: window.scrollTo,
};

function restoreGlobals() {
  vi.unstubAllGlobals();
  while (created.length) created.pop()?.remove();
  vi.restoreAllMocks();
  if (originals.scrollY) Object.defineProperty(window, 'scrollY', originals.scrollY);
  if (originals.innerHeight) Object.defineProperty(window, 'innerHeight', originals.innerHeight);
  window.scrollTo = originals.scrollTo;
  document.documentElement.style.scrollBehavior = '';
  document.body.classList.remove('menu-open');
  cancelAnchorScroll();
}

afterEach(restoreGlobals);

function setScrollTop(value: number) {
  Object.defineProperty(window, 'scrollY', { configurable: true, get: () => value });
}

/** Install fake geometry + a rAF clock that advances only when pumped. */
function installEnvironment({ scrollTop = 0, viewport = 800, pageHeight = 6000, headerHeight = 96, paddingTop = '140px' }: Geometry = {}) {
  let top = scrollTop;
  Object.defineProperty(window, 'scrollY', { configurable: true, get: () => top });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: viewport });
  Object.defineProperty(document.documentElement, 'scrollHeight', {
    configurable: true,
    get: () => pageHeight,
  });

  const header = document.createElement('header');
  header.className = 'site-header';
  header.getBoundingClientRect = () => rect(0, headerHeight, 100);
  document.body.append(header);
  created.push(header);

  const scrollTo = vi.fn((input: ScrollToOptions | number) => {
    const next = typeof input === 'number' ? input : input.top ?? 0;
    top = Math.max(0, Math.min(next, pageHeight - viewport));
    setScrollTop(top);
  });
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo;

  vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element) => ({
    paddingTop: (element as HTMLElement).dataset.paddingTop ?? paddingTop,
  }) as CSSStyleDeclaration);

  let queue: FrameRequestCallback[] = [];
  // Start from a realistic monotonic timestamp: a clock beginning at 0 hides
  // bugs where an unset start time makes the first frame look finished.
  let clock = performance.now();
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    queue.push(callback);
    return queue.length;
  });
  vi.stubGlobal('cancelAnimationFrame', () => undefined);

  return {
    header,
    scrollTo,
    get scrollTop() {
      return top;
    },
    setScrollTop(value: number) {
      top = value;
      setScrollTop(value);
    },
    /** Run queued frames until the animation stops or `frames` are spent. */
    pump(frames = 120, step = 16) {
      for (let index = 0; index < frames; index += 1) {
        if (!queue.length) break;
        const pending = queue;
        queue = [];
        clock += step;
        pending.forEach((callback) => callback(clock));
      }
      return queue.length;
    },
  };
}

const rect = (top: number, height: number, width: number) => ({
  top,
  height,
  width,
  bottom: top + height,
  left: 0,
  right: width,
  x: 0,
  y: top,
  toJSON: () => undefined,
});

/**
 * A section whose *document* top is `documentTop`. `getBoundingClientRect` is
 * viewport-relative in a real browser, so it is derived from the live scroll
 * position here; a fixed rect would make a second measurement double-count
 * the scroll offset.
 */
function section(documentTop: number, paddingTop = '140px') {
  const element = document.createElement('section');
  element.id = 'work';
  element.style.paddingTop = paddingTop;
  element.dataset.paddingTop = paddingTop;
  element.getBoundingClientRect = () => rect(documentTop - window.scrollY, 900, 1200);
  document.body.append(element);
  created.push(element);
  return element;
}

describe('anchor landing position', () => {
  it('lands on the section content, not its padding box', () => {
    installEnvironment({ headerHeight: 96 });
    const target = section(2000, '140px');

    // 2000 (section top) + 140 (its own padding) - (96 header + 24 gap)
    expect(anchorDestination(target)).toBe(2020);
  });

  it('uses the live header height so the narrower scrolled header is respected', () => {
    const env = installEnvironment({ headerHeight: 76 });
    env.header.getBoundingClientRect = () => rect(0, 76, 100);
    const target = section(2000, '140px');

    expect(anchorDestination(target)).toBe(2000 + 140 - (76 + 24));
  });

  it('adapts to the section padding at each breakpoint', () => {
    installEnvironment({ headerHeight: 78 });
    const target = section(2000, '82px');

    expect(anchorDestination(target)).toBe(2000 + 82 - (78 + 24));
  });

  it('never scrolls past the end of the document', () => {
    installEnvironment({ headerHeight: 96, pageHeight: 3000, viewport: 800 });
    const target = section(2600, '140px');

    // The natural destination is 2740; the maximum is 3000 - 800.
    expect(anchorDestination(target)).toBe(2200);
  });

  it('clamps a section that starts under the header', () => {
    installEnvironment({ headerHeight: 96 });
    const target = section(40, '140px');

    // 40 + 140 - (96 + 24) is still positive, so this is not clamped...
    expect(anchorDestination(target)).toBe(60);

    // ...but a section inside the header band cannot produce a negative scroll.
    const atTop = section(10, '0px');
    expect(anchorDestination(atTop)).toBe(0);
  });
});

describe('programmatic anchor scroll', () => {
  it('glides to the destination and lands exactly on it', () => {
    const env = installEnvironment({ headerHeight: 96 });
    const target = section(2000, '140px');

    scrollToAnchor(target, { mode: 'smooth' });

    // The first frames must ease in, not skip to the end: a teleport means the
    // animation never started (the first frame is the measurement frame and
    // legitimately moves 0px).
    env.pump(4);
    expect(env.scrollTop).toBeGreaterThan(0);
    expect(env.scrollTop).toBeLessThan(2020 / 2);

    const frames = env.pump();
    expect(frames).toBe(0);
    expect(env.scrollTop).toBe(2020);
    // It must actually animate rather than teleport.
    expect(env.scrollTo.mock.calls.length).toBeGreaterThan(3);
  });

  it('retargets when the page grows above the destination mid-flight', () => {
    const env = installEnvironment({ headerHeight: 96 });
    const target = section(2000, '140px');

    scrollToAnchor(target, { mode: 'smooth' });
    env.pump(4);
    expect(env.scrollTop).toBeLessThan(2020);

    // The Earlier-roles disclosure opened, pushing the section 377px down.
    target.getBoundingClientRect = () => rect(2377 - window.scrollY, 900, 1200);
    env.pump();

    expect(env.scrollTop).toBe(2020 + 377);
  });

  it('waits for the collapsing header before it lands', () => {
    // Leaving the top animates the header 96px -> 76px over 250ms. A run that
    // finished on the first frame would park a header-height low.
    const env = installEnvironment({ headerHeight: 96 });
    const target = section(2000, '140px');

    scrollToAnchor(target, { mode: 'smooth' });
    env.pump(6);
    expect(env.scrollTop).toBeLessThan(2020);

    // The header has finished collapsing; the destination is now 20px higher.
    env.header.getBoundingClientRect = () => rect(0, 76, 100);
    env.pump();

    expect(env.scrollTop).toBe(2040);
  });

  it('jumps instantly for reduced motion', () => {
    const env = installEnvironment({ headerHeight: 96 });
    const target = section(2000, '140px');
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList);

    scrollToAnchor(target, { mode: 'smooth' });

    expect(env.scrollTop).toBe(2020);
    expect(env.scrollTo).toHaveBeenCalledTimes(1);
  });

  it('stops immediately when the reader takes over', () => {
    const env = installEnvironment({ headerHeight: 96 });
    const target = section(3000, '140px');

    scrollToAnchor(target, { mode: 'smooth' });
    env.pump(3);
    const interruptedAt = env.scrollTop;
    window.dispatchEvent(new Event('wheel'));
    env.pump(20);

    expect(env.scrollTop).toBe(interruptedAt);
  });

  it('waits for the mobile menu to release the page', () => {
    const env = installEnvironment({ headerHeight: 78 });
    const target = section(2000, '82px');
    document.body.classList.add('menu-open');

    scrollToAnchor(target, { mode: 'smooth' });
    env.pump(4);
    // Locked page: nothing has moved yet.
    expect(env.scrollTop).toBe(0);

    document.body.classList.remove('menu-open');
    env.pump();

    expect(env.scrollTop).toBe(2000 + 82 - (78 + 24));
  });

  it('suspends native smooth scrolling while it animates', () => {
    const env = installEnvironment({ headerHeight: 96 });
    const target = section(1200, '140px');

    scrollToAnchor(target, { mode: 'smooth' });
    env.pump(4);
    expect(document.documentElement.style.scrollBehavior).toBe('auto');
    env.pump();

    expect(document.documentElement.style.scrollBehavior).toBe('');
  });
});

describe('anchor link interception', () => {
  function Harness() {
    useAnchorScroll();
    return (
      <nav>
        <a href="#work">Work</a>
      </nav>
    );
  }

  it('scrolls, updates the URL, and does not reload', () => {
    const env = installEnvironment({ headerHeight: 96 });
    section(2000, '140px');
    render(<Harness />);

    window.history.replaceState(null, '', '/');
    const link = document.querySelector('a[href="#work"]')!;
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 });
    link.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(window.location.hash).toBe('#work');

    act(() => {
      env.pump();
    });
    expect(env.scrollTop).toBe(2020);
  });

  it('leaves modified clicks to the browser', () => {
    installEnvironment({ headerHeight: 96 });
    section(2000, '140px');
    render(<Harness />);

    const link = document.querySelector('a[href="#work"]')!;
    const event = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      metaKey: true,
    });
    link.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
  });

  it('corrects the initial fragment jump once fonts settle', () => {
    const env = installEnvironment({ headerHeight: 96 });
    section(2000, '140px');
    window.history.replaceState(null, '', '/#work');

    render(<Harness />);
    act(() => {
      env.pump();
    });

    expect(env.scrollTop).toBe(2020);
    window.history.replaceState(null, '', '/');
  });
});
