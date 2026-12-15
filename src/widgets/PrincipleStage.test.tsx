import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { PrincipleStage } from './PrincipleStage';
import { siteContent } from '../data/data';

// Stub the canvas fallback and jsdom's unimplemented Pointer Capture API
// (jsdom defines neither setPointerCapture nor hasPointerCapture, and can
// throw "Not implemented"). Component behavior itself is not faked.

describe('PrincipleStage', () => {
  beforeAll(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    Element.prototype.setPointerCapture = vi.fn();
    Element.prototype.releasePointerCapture = vi.fn();
    Element.prototype.hasPointerCapture = vi.fn(() => true);
  });

  it('renders the compass shell and controls without crashing', async () => {
    const { unmount } = render(<PrincipleStage />);

    expect(
      screen.getByRole('group', { name: /how i work: four working principles/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /show the next working principle/i }),
    ).toBeInTheDocument();
    // The compass is a lazy chunk; its accessible image arrives async.
    expect(
      await screen.findByRole('img', { name: /four working principles/i }),
    ).toBeInTheDocument();

    unmount();
  });

  it('shows the selected principle throughout the complete cycle', async () => {
    render(<PrincipleStage />);
    const button = await screen.findByRole('button', { name: 'Show the next working principle' });
    const principles = siteContent.principles;

    for (let index = 0; index < principles.length; index += 1) {
      expect(document.querySelector('.scene-status strong'))
        .toHaveTextContent(principles[index]!.label.toUpperCase());
      expect(document.querySelector('.scene-status > span')).toHaveTextContent(`0${index + 1}`);
      fireEvent.click(button);
    }

    expect(document.querySelector('.scene-status strong'))
      .toHaveTextContent(principles[0]!.label.toUpperCase());
    expect(screen.getByRole('group').querySelector('[aria-live]')).toHaveTextContent(
      `Showing ${principles[0]!.label}, ${principles[0]!.kicker.toLowerCase()}. Step 1 of ${principles.length}.`,
    );
  });

  it('advances from the dial with Enter and Space without acting on a drag', () => {
    render(<PrincipleStage />);
    const shell = screen.getByRole('group');
    const current = () => document.querySelector('.scene-status strong')?.textContent;
    fireEvent.keyDown(shell, { key: 'Enter' });
    expect(current()).toContain('QUESTION');
    fireEvent.keyDown(shell, { key: ' ' });
    expect(current()).toContain('BUILD');

    fireEvent.pointerDown(shell, {
      button: 0, isPrimary: true, pointerId: 1, clientX: 0, clientY: 0,
    });
    fireEvent.pointerMove(shell, { pointerId: 1, clientX: 20, clientY: 0 });
    fireEvent.pointerUp(shell, { pointerId: 1, clientX: 20, clientY: 0 });
    expect(current()).toContain('BUILD');
  });

  it('shows the complete working process in plain language', () => {
    expect(siteContent.principles.map(({ label, kicker }) => `${label}: ${kicker}`)).toEqual([
      'Understand: READ THE SYSTEM FIRST',
      'Question: FIND THE REAL PROBLEM',
      'Build: SHIP THE SMALLEST FIX',
      'Verify: PROVE IT HOLDS',
    ]);
  });

  it('does not instruct reduced-motion users to use disabled rotation controls', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }) as unknown as MediaQueryList);
    render(<PrincipleStage />);
    const compass = screen.getByRole('group');
    expect(compass).toHaveAccessibleName(siteContent.hero.compass.reducedMotionShellLabel);
    expect(compass).not.toHaveAccessibleName(/arrow keys/i);
  });
});
