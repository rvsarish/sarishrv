import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { siteContent } from '../data/data';
import { Contact, Experience, FeaturedProject, Stack, Education, Story } from './Sections';

// Section numbering is derived from array position in two places
// (timeline items and note projects), so reordering or inserting content
// must never duplicate or skip a number. These tests pin the contract:
// numbers are sequential, unique, zero-padded, and consistent with the
// content arrays that drive them.

describe('section numbering', () => {
  it('numbers experience timeline items sequentially from 01', () => {
    render(<Experience />);
    const markers = [...document.querySelectorAll('.experience-card .experience-number')]
      .map((node) => node.textContent);
    const expected = siteContent.experience.roles.map((_, index) => String(index + 1).padStart(2, '0'));
    expect(markers).toEqual(expected);
    expect(new Set(markers).size).toBe(markers.length);
  });

  it('numbers all project cards sequentially from 01', () => {
    render(<FeaturedProject />);
    const numbers = [...document.querySelectorAll('.project-card-number')]
      .map((node) => node.textContent);
    const expected = siteContent.projects.entries
      .map((_, index) => String(index + 1).padStart(2, '0'));
    expect(numbers).toEqual(expected);
    expect(new Set(numbers).size).toBe(numbers.length);
  });

  it('numbers skill groups sequentially from 01', () => {
    render(<Stack />);
    const numbers = [...document.querySelectorAll('.stack-card-heading small')]
      .map((node) => node.textContent);
    const expected = siteContent.skills.groups.map((_, index) => String(index + 1).padStart(2, '0'));
    expect(numbers).toEqual(expected);
  });
});

describe('experience structure', () => {
  it('keeps each company, period, description, and role status together', () => {
    const { container } = render(<Experience />);
    const cards = [...container.querySelectorAll<HTMLElement>('.experience-card')];
    expect(cards).toHaveLength(siteContent.experience.roles.length);

    cards.forEach((card, index) => {
      const role = siteContent.experience.roles[index];
      expect(card.querySelector('h3')).toHaveTextContent(role.company);
      expect(card).toHaveTextContent(role.period);
      expect(card).toHaveTextContent(role.role);
      expect(card).toHaveTextContent(role.description);
      expect(Boolean(card.querySelector('.current-badge'))).toBe(Boolean(role.current));
      expect(Boolean(card.querySelector('.intern-badge'))).toBe(Boolean(role.intern));
    });
  });

  it('keeps earlier experiences accessible without expanding primary roles in the main list', () => {
    render(<Experience />);
    const disclosure = document.querySelector('.earlier');
    expect(disclosure).not.toBeNull();
    expect(disclosure).not.toHaveAttribute('open');
    for (const role of siteContent.experience.earlierRoles) {
      expect(disclosure).toHaveTextContent(role.company);
    }
    fireEvent.click(document.querySelector('.earlier summary')!);
    expect(disclosure).toHaveAttribute('open');
  });
});

describe('experience motion and graphics', () => {
  it('staggers card reveals and keeps the trajectory decorative', () => {
    const { container } = render(<Experience />);
    const cards = [...container.querySelectorAll<HTMLElement>('.experience-card')];

    cards.forEach((card, index) => {
      expect(card.style.getPropertyValue('--reveal-index')).toBe(String(index));
    });

    const spark = container.querySelector('.experience-spark');
    expect(spark).toHaveAttribute('aria-hidden', 'true');

    const nodes = [...container.querySelectorAll('.experience-spark-node')];
    expect(nodes).toHaveLength(
      siteContent.experience.roles.length + siteContent.experience.earlierRoles.length,
    );
    // Exactly one node marks the present role, and it is the last one.
    expect(nodes.filter((node) => node.classList.contains('is-live'))).toHaveLength(1);
    expect(nodes.at(-1)).toHaveClass('is-live');
  });

  it('tracks the pointer glow per card only when motion and a fine pointer allow it', () => {
    const originalMatchMedia = window.matchMedia;
    const media = (query: string) => ({
      matches: !query.includes('reduce') && query.includes('hover'),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
    window.matchMedia = media as unknown as typeof window.matchMedia;

    const rafCallbacks: FrameRequestCallback[] = [];
    const originalRaf = window.requestAnimationFrame;
    window.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      rafCallbacks.push(callback);
      return rafCallbacks.length;
    }) as unknown as typeof window.requestAnimationFrame;

    try {
      const { container } = render(<Experience />);
      const card = container.querySelector('.experience-card') as HTMLElement;
      card.getBoundingClientRect = () => ({
        left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

      fireEvent.pointerMove(card, { clientX: 50, clientY: 25, pointerType: 'mouse' });
      expect(rafCallbacks).toHaveLength(1);
      rafCallbacks[0]?.(0);

      expect(card.style.getPropertyValue('--glow-x')).toBe('25%');
      expect(card.style.getPropertyValue('--glow-y')).toBe('25%');

      // Coarse pointers must not schedule another frame.
      fireEvent.pointerMove(card, { clientX: 10, clientY: 10, pointerType: 'touch' });
      expect(rafCallbacks).toHaveLength(1);
    } finally {
      window.requestAnimationFrame = originalRaf;
      window.matchMedia = originalMatchMedia;
    }
  });
});

describe('earlier roles disclosure', () => {
  it('never opens or closes unless the reader uses its summary', () => {
    const originalIntersectionObserver = window.IntersectionObserver;
    const observe = vi.fn();
    class MockIntersectionObserver {
      observe = observe;
      disconnect = vi.fn();
    }
    window.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver;
    try {
      render(<Experience />);

      const disclosure = document.querySelector<HTMLDetailsElement>('.earlier')!;
      expect(disclosure).not.toHaveAttribute('open');
      // No viewport observer may watch the disclosure or its summary.
      for (const target of observe.mock.calls.map(([element]) => element)) {
        expect(disclosure.contains(target)).toBe(false);
      }

      fireEvent.click(disclosure.querySelector('summary')!);
      expect(disclosure).toHaveAttribute('open');
      fireEvent(window, new Event('scroll'));
      fireEvent(window, new Event('anchor-scroll:start'));
      fireEvent(window, new Event('anchor-scroll:end'));
      expect(disclosure).toHaveAttribute('open');

      fireEvent.click(disclosure.querySelector('summary')!);
      expect(disclosure).not.toHaveAttribute('open');
      fireEvent(window, new Event('scroll'));
      expect(disclosure).not.toHaveAttribute('open');
    } finally {
      if (originalIntersectionObserver) {
        window.IntersectionObserver = originalIntersectionObserver;
      } else {
        delete (window as unknown as { IntersectionObserver?: unknown }).IntersectionObserver;
      }
    }
  });
});

describe('project structure', () => {
  it('renders every entry in a consistent card with its technologies and source link', () => {
    render(<FeaturedProject />);

    const cards = [...document.querySelectorAll('.project-grid .project-card')];
    expect(cards).toHaveLength(siteContent.projects.entries.length);

    cards.forEach((card, index) => {
      const project = siteContent.projects.entries[index];
      expect(card).toHaveTextContent(project.title);
      expect(card).toHaveTextContent(project.accent);
      expect(card).toHaveTextContent(project.description);
      expect([...card.querySelectorAll('.project-stack li')].map((item) => item.textContent))
        .toEqual(project.stack);
      const link = card.querySelector('.project-card-link');
      expect(link).toHaveAttribute('href', project.href);
      expect(link).toHaveAttribute('target', '_blank');
    });
  });

  it('keeps the GitHub callout separate from the project numbering and links to the profile', () => {
    render(<FeaturedProject />);

    const callout = document.querySelector('.work-github-strip');
    expect(callout).toHaveAttribute('href', siteContent.links.github.url);
    expect(callout).toHaveTextContent(siteContent.githubCard.heading);
    expect(callout).toHaveTextContent(siteContent.githubCard.headingEmphasis);
    expect(callout?.querySelector('.project-card-number')).toBeNull();
  });
});

describe('skill structure', () => {
  it('renders each skill as a separate list item under its labelled category', () => {
    render(<Stack />);

    const rows = [...document.querySelectorAll<HTMLElement>('.skill-row')];
    const expectedRows = siteContent.skills.groups.flatMap((group) => group.groups);
    expect(rows).toHaveLength(expectedRows.length);

    rows.forEach((row, index) => {
      const [label, skills] = expectedRows[index];
      expect(row.querySelector('dt')).toHaveTextContent(label);
      const items = [...row.querySelectorAll('.skill-tags li')].map((item) => item.textContent);
      expect(items).toEqual(skills.split(' · '));
    });
  });
});

describe('background narrative', () => {
  it('renders the background copy without repeating the hero portrait', () => {
    render(<Story />);
    for (const paragraph of siteContent.story.paragraphs) {
      expect(screen.getByText(paragraph)).toBeInTheDocument();
    }
    // The portrait belongs to the hero only — one photo, one place.
    expect(screen.queryByRole('img')).toBeNull();
    expect(document.querySelector('.story-portrait')).toBeNull();
  });

  it('puts the working-principles dial in the portrait column of Background', () => {
    render(<Story />);
    const stage = document.querySelector('.story-stage');
    expect(stage).not.toBeNull();
    expect(stage?.closest('section#story')).not.toBeNull();
    expect(stage?.closest('.story-content')).not.toBeNull();
    expect(screen.getByRole('group', { name: /how i work: four working principles/i }))
      .toBeInTheDocument();
  });
});

// Each section mounts with a stable id that the navigation links to. A
// rename here breaks every nav anchor, so the id is pinned to the section
// component rather than to prose that is free to change.
describe('section anchors', () => {
  it.each([
    ['story', Story],
    ['experience', Experience],
    ['work', FeaturedProject],
    ['stack', Stack],
    ['education', Education],
    ['contact', Contact],
  ] as const)('renders section#%s', (id, Component) => {
    render(<Component />);
    expect(document.querySelector(`section#${id}`)).not.toBeNull();
  });
});

// CopyCard must copy through the async Clipboard API and, when that API is
// unavailable or fails, fall back to the hidden-textarea execCommand path.
describe('CopyCard clipboard behavior', () => {
  const findCopyButton = () => {
    // Click-to-copy methods are buttons; linked methods render anchors.
    const buttons = screen.queryAllByRole('button') as HTMLButtonElement[];
    const copyButton = buttons.find((button) => button.className.includes('contact-copy'));
    expect(copyButton).toBeDefined();
    return copyButton!;
  };

  it('copies the value and announces the copied state through the Clipboard API', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<Contact />);
    const copyCard = findCopyButton();
    fireEvent.click(copyCard);
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/./));
    });
    await waitFor(() => {
      // The copied state appears in both the visible label and the
      // screen-reader status region — one announcement, two elements.
      expect(screen.getAllByText(siteContent.accessibility.copied).length).toBeGreaterThan(0);
    });
  });

  it('falls back to execCommand when the Clipboard API rejects', async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    const execCommand = vi.fn().mockReturnValue(true);
    document.execCommand = execCommand;
    render(<Contact />);
    const copyCard = findCopyButton();
    fireEvent.click(copyCard);
    await waitFor(() => {
      expect(execCommand).toHaveBeenCalledWith('copy');
    });
    await waitFor(() => {
      // The copied state appears in both the visible label and the
      // screen-reader status region — one announcement, two elements.
      expect(screen.getAllByText(siteContent.accessibility.copied).length).toBeGreaterThan(0);
    });
  });
});
