import { describe, expect, it } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { Icon, ExternalLink, Header } from './components';
import { siteContent } from '../data/data';

const skillGroups = siteContent.skills.groups;

// Skill-group icon names live in content data, not JSX literals, so a
// dead-code sweep that only scans .tsx strings can silently remove them.
// This test resolves every data-driven icon name against the component
// and fails if any is missing.

describe('Icon', () => {
  it('renders the skill-group icons referenced by content data', () => {
    for (const group of skillGroups) {
      const { container } = render(<Icon name={group.icon} />);
      // A missing icon renders an empty SVG (no paths).
      expect(
        container.querySelector('svg')?.innerHTML,
        `icon "${group.icon}" for group "${group.title}" is missing`,
      ).not.toBe('');
    }
  });

  it('renders every contact icon referenced by content data', () => {
    for (const method of siteContent.contact.methods) {
      const { container } = render(<Icon name={method.icon} />);
      expect(container.querySelector('svg')?.innerHTML).not.toBe('');
    }
  });

  it('renders the recognizable LeetCode brand mark as a filled glyph', () => {
    const { container } = render(<Icon name="leetcode" />);
    const path = container.querySelector('svg path');
    expect(path).toHaveAttribute('fill', 'currentColor');
    expect(path).toHaveAttribute('stroke', 'none');
    // The LeetCode mark includes its distinctive bottom problem bar. A
    // generic chevron placeholder does not.
    expect(path?.getAttribute('d')).toContain('zm-2.866 12.815');
  });

  it('renders the default ExternalLink icon', () => {
    const { container } = render(<ExternalLink href="https://github.com/rvsarish">GitHub</ExternalLink>);
    expect(container.querySelector('svg')?.innerHTML).not.toBe('');
  });
});

// The mobile menu focuses its first link after opening. The nav is
// `visibility: hidden` until the open class lands on a later frame, and a
// hidden element cannot take focus, so the focus call must be deferred by at
// least two frames. jsdom has no layout or CSS, so it cannot reproduce the
// hidden-element failure itself; instead this pins the deferral contract,
// which is what makes the browser behaviour correct.
describe('Header mobile menu', () => {
  it('defers the first-link focus by at least two animation frames', async () => {
    const originalRaf = window.requestAnimationFrame;
    const queue: FrameRequestCallback[] = [];
    window.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      queue.push(callback);
      return queue.length;
    }) as typeof window.requestAnimationFrame;

    try {
      const { container } = render(<Header />);
      const toggle = container.querySelector<HTMLButtonElement>('.menu-toggle');
      const nav = container.querySelector('nav');
      expect(toggle).not.toBeNull();

      toggle?.click();
      await waitFor(() => {
        expect(toggle?.getAttribute('aria-expanded')).toBe('true');
      });

      // One frame must not be enough: that is the timing that failed, because
      // the nav was still `visibility: hidden` at that point.
      queue.shift()?.(0);
      expect(nav?.contains(document.activeElement)).toBe(false);

      // The second frame runs after the open class has been applied.
      queue.shift()?.(0);
      expect(nav?.contains(document.activeElement)).toBe(true);
    } finally {
      window.requestAnimationFrame = originalRaf;
    }
  });
});
