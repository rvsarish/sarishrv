import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Hero } from './Hero';
import { siteContent } from '../data/data';

describe('Hero', () => {
  it('puts the introduction and the portrait on the first screen, without the compass', () => {
    const { unmount } = render(<Hero />);

    expect(
      screen.getByRole('heading', { level: 1, name: /clarity into systems/i }),
    ).toBeInTheDocument();

    const portrait = screen.getByRole('img', { name: siteContent.story.portrait.alt });
    expect(portrait).toHaveAttribute('src', siteContent.story.portrait.src);
    expect(portrait).toHaveAttribute('width', '720');
    expect(portrait).toHaveAttribute('height', '960');

    // The working-principles dial belongs to the Background section.
    expect(screen.queryByRole('group')).toBeNull();
    expect(document.querySelector('.scene-shell')).toBeNull();

    unmount();
  });

  it('keeps the name clearly bold in the introduction', () => {
    render(<Hero />);
    const strong = document.querySelector('.hero-description strong');
    expect(strong).toHaveTextContent(siteContent.profile.name);
  });

  it('keeps the primary actions and the capabilities footer', () => {
    render(<Hero />);
    expect(screen.getByRole('link', { name: new RegExp(siteContent.hero.primaryAction, 'i') }))
      .toHaveAttribute('href', '#experience');
    for (const capability of siteContent.hero.capabilities) {
      expect(screen.getByText(capability)).toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: siteContent.hero.scrollAriaLabel }))
      .toHaveAttribute('href', '#story');
  });
});
