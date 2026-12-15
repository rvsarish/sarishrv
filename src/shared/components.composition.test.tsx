import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CopyCard, ExternalLink, Header, Icon, TiltCard } from './components';
import { siteContent } from '../data/data';

// --- TiltCard ---------------------------------------------------------------
// TiltCard throttles pointer handling through requestAnimationFrame and
// bails out entirely under reduced motion or coarse pointers. jsdom has no
// layout (getBoundingClientRect returns zeros), so these tests pin the
// contract pieces that are observable: the rAF throttle coalesces moves,
// properties are only written inside a frame, and reset clears them.

describe('TiltCard', () => {
  it('renders children with variant and custom class names', () => {
    const { container } = render(
      <TiltCard variant="note" className="custom">
        <p>card body</p>
      </TiltCard>,
    );
    const card = container.querySelector('.tilt-card');
    expect(card).not.toBeNull();
    expect(card?.classList.contains('tilt-card--note')).toBe(true);
    expect(card?.classList.contains('custom')).toBe(true);
    expect(screen.getByText('card body')).toBeInTheDocument();
  });

  it('coalesces pointer moves into a single animation frame and writes tilt properties', () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    const raf = vi.fn((callback: FrameRequestCallback) => {
      rafCallbacks.push(callback);
      return rafCallbacks.length;
    });
    const originalRaf = window.requestAnimationFrame;
    window.requestAnimationFrame = raf as unknown as typeof window.requestAnimationFrame;

    const originalMatchMedia = window.matchMedia;
    // Fine pointer + motion allowed, so canTilt resolves true.
    window.matchMedia = ((query: string) => ({
      matches: !query.includes('reduce'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      onchange: null,
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;

    try {
      const { container } = render(
        <TiltCard>
          <p>tilt me</p>
        </TiltCard>,
      );
      const card = container.querySelector('.tilt-card') as HTMLDivElement;

      // Two moves before any frame runs must schedule exactly one rAF.
      fireEvent.pointerMove(card, { clientX: 40, clientY: 30, pointerType: 'mouse' });
      fireEvent.pointerMove(card, { clientX: 60, clientY: 50, pointerType: 'mouse' });
      expect(raf).toHaveBeenCalledTimes(1);

      // Running the frame writes the tilt and glow custom properties.
      rafCallbacks[0]?.(0);
      expect(card.style.getPropertyValue('--glow-x')).not.toBe('');
      expect(card.style.getPropertyValue('--rotate-x')).not.toBe('');

      // Leaving the card resets the rotation.
      fireEvent.pointerLeave(card);
      expect(card.style.getPropertyValue('--rotate-x')).toBe('0deg');
      expect(card.style.getPropertyValue('--rotate-y')).toBe('0deg');
    } finally {
      window.requestAnimationFrame = originalRaf;
      window.matchMedia = originalMatchMedia;
    }
  });

  it('ignores touch pointers', () => {
    const raf = vi.fn();
    const originalRaf = window.requestAnimationFrame;
    window.requestAnimationFrame = raf as unknown as typeof window.requestAnimationFrame;
    try {
      const { container } = render(<TiltCard><p>t</p></TiltCard>);
      fireEvent.pointerMove(container.querySelector('.tilt-card')!, { clientX: 5, clientY: 5, pointerType: 'touch' });
      expect(raf).not.toHaveBeenCalled();
    } finally {
      window.requestAnimationFrame = originalRaf;
    }
  });
});

// --- CopyCard ---------------------------------------------------------------
// CopyCard copies through the async Clipboard API, announces success or
// failure, and restores focus after the hidden-textarea fallback.

describe('CopyCard', () => {
  it('copies its value and announces the copied state', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<CopyCard icon="mail" label="EMAIL" value="someone@example.com" />);
    const button = screen.getByRole('button', { name: /copy/i });
    fireEvent.click(button);
    expect(writeText).toHaveBeenCalledWith('someone@example.com');
    await waitFor(() => {
      // One announcement, two elements (visible label + sr-only status).
      expect(screen.getAllByText(siteContent.accessibility.copied).length).toBeGreaterThan(0);
    });
  });

  it('falls back to execCommand when the Clipboard API rejects', async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    const execCommand = vi.fn().mockReturnValue(true);
    document.execCommand = execCommand;
    render(<CopyCard icon="phone" label="PHONE" value="+1 555" />);
    fireEvent.click(screen.getByRole('button', { name: /copy/i }));
    await waitFor(() => {
      expect(execCommand).toHaveBeenCalledWith('copy');
    });
    await waitFor(() => {
      expect(screen.getAllByText(siteContent.accessibility.copied).length).toBeGreaterThan(0);
    });
  });

  it('uses the fallback when the async Clipboard API is unavailable', async () => {
    Object.assign(navigator, { clipboard: undefined });
    document.execCommand = vi.fn().mockReturnValue(true);
    render(<CopyCard icon="phone" label="PHONE" value="+1 555" />);
    fireEvent.click(screen.getByRole('button', { name: /copy/i }));
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(siteContent.accessibility.copied);
    });
  });

  it('announces failure when both copy paths return false', async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    document.execCommand = vi.fn().mockReturnValue(false);
    render(<CopyCard icon="mail" label="EMAIL" value="x@y.z" />);
    fireEvent.click(screen.getByRole('button', { name: /copy/i }));
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(siteContent.accessibility.failed);
    });
    expect(document.querySelector('textarea')).toBeNull();
  });

  it('contains a throwing fallback and restores focus to the button', async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    document.execCommand = vi.fn().mockImplementation(() => { throw new Error('unsupported'); });
    render(<CopyCard icon="mail" label="EMAIL · CLICK TO COPY" value="x@y.z" />);
    const button = screen.getByRole('button', { name: 'Copy EMAIL: x@y.z' });
    button.focus();
    fireEvent.click(button);
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(siteContent.accessibility.failed);
    });
    expect(button).toHaveFocus();
    expect(document.querySelector('textarea')).toBeNull();
  });
});

// --- Header keyboard trap ---------------------------------------------------

describe('Header keyboard trap', () => {
  it('closes the menu on Escape and restores focus to the toggle', async () => {
    const { container } = render(<Header />);
    const toggle = container.querySelector<HTMLButtonElement>('.menu-toggle')!;
    fireEvent.click(toggle);
    await waitFor(() => {
      expect(toggle.getAttribute('aria-expanded')).toBe('true');
    });

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
    });
    expect(document.activeElement).toBe(toggle);
    expect(document.body.classList.contains('menu-open')).toBe(false);
  });

  it('wraps Tab focus from the last nav link back to the toggle', async () => {
    const { container } = render(<Header />);
    const toggle = container.querySelector<HTMLButtonElement>('.menu-toggle')!;
    fireEvent.click(toggle);
    await waitFor(() => {
      expect(toggle.getAttribute('aria-expanded')).toBe('true');
    });

    const links = [...container.querySelectorAll<HTMLAnchorElement>('nav a[href]')];
    const last = links[links.length - 1]!;
    last.focus();
    expect(document.activeElement).toBe(last);

    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(toggle);

    // Shift+Tab from the toggle wraps forward to the last link.
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('toggles scrolled styling from the scroll listener', async () => {
    // The listener registers during render's effects, so intercept first.
    const scrollListeners: ((event: Event) => void)[] = [];
    const originalAdd = window.addEventListener;
    window.addEventListener = vi.fn(((type: string, listener: EventListener) => {
      if (type === 'scroll') scrollListeners.push(listener as (event: Event) => void);
      return originalAdd.call(window, type, listener);
    }) as unknown as typeof window.addEventListener);

    const scrollY = Object.getOwnPropertyDescriptor(window, 'scrollY');
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 100 });
    try {
      const { container } = render(<Header />);
      const header = container.querySelector('.site-header')!;
      // render's initial update ran with scrollY mocked to 100.
      expect(header.classList.contains('is-scrolled')).toBe(true);

      Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
      scrollListeners.forEach((listener) => listener(new Event('scroll')));
      // The scroll handler is rAF-throttled; run the scheduled frame.
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
      await waitFor(() => {
        expect(header.classList.contains('is-scrolled')).toBe(false);
      });

      Object.defineProperty(window, 'scrollY', { configurable: true, value: 100 });
      scrollListeners.forEach((listener) => listener(new Event('scroll')));
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
      await waitFor(() => {
        expect(header.classList.contains('is-scrolled')).toBe(true);
      });
    } finally {
      window.addEventListener = originalAdd;
      if (scrollY) Object.defineProperty(window, 'scrollY', { configurable: true, value: scrollY.value });
    }
  });
});

// --- ExternalLink / Icon smoke ----------------------------------------------

describe('shared ui exports', () => {
  it('opens external links in a new tab with a screen-reader note', () => {
    const { container } = render(<ExternalLink href="https://example.com/">Example</ExternalLink>);
    const link = container.querySelector('a')!;
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(container.querySelector('.sr-only')?.textContent).toBe(siteContent.accessibility.opensInNewTab);
  });

  it('renders an svg for a known icon', () => {
    const { container } = render(<Icon name="arrow" />);
    expect(container.querySelector('svg')?.innerHTML).not.toBe('');
  });
});
