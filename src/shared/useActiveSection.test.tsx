import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useActiveSection } from './useActiveSection';

// The browser supplies section geometry; jsdom does not. This test drives the
// hook's calculation directly so the active-link contract is not guessed from
// an IntersectionObserver mock that reports entries on an arbitrary schedule.

afterEach(() => {
  vi.restoreAllMocks();
});

describe('active navigation section', () => {
  it('uses the section under the line beneath the fixed header', () => {
    const geometry: Record<string, { top: number; bottom: number }> = {
      story: { top: -700, bottom: -20 },
      work: { top: 0, bottom: 1000 },
      stack: { top: 1000, bottom: 1800 },
    };
    vi.spyOn(document, 'getElementById').mockImplementation((id) => {
      const rect = geometry[id];
      if (!rect) return null;
      return { getBoundingClientRect: () => ({ ...rect, width: 100, height: rect.bottom - rect.top }) } as HTMLElement;
    });

    render(<Result ids={['story', 'work', 'stack']} />);
    expect(screen.getByTestId('active-section')).toHaveTextContent('work');
  });

  it('does not mark a section merely because its top already passed', () => {
    // jsdom reports a zero-height page by default; keep it away from the
    // real browser's "at the bottom of the document" contact-section case.
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(4000);
    vi.spyOn(document, 'getElementById').mockImplementation((id) => ({
      getBoundingClientRect: () => ({ top: id === 'story' ? -900 : 700, bottom: id === 'story' ? -500 : 1600 }),
    }) as HTMLElement);

    render(<Result ids={['story', 'work']} />);
    expect(screen.getByTestId('active-section')).toBeEmptyDOMElement();
  });
});

function Result({ ids }: { ids: readonly string[] }) {
  return <output data-testid="active-section">{useActiveSection(ids)}</output>;
}
