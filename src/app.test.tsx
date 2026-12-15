import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi, afterEach } from 'vitest';
import App from './app';
import { siteContent } from './data/data';

vi.mock('./widgets/Hero', () => ({ default: () => <div /> }));
vi.mock('./shared/PointerGlow', () => ({ default: () => null }));
// Scope this suite to the footer only. Header is a separate concern, so replace
// it with a marker: this keeps the footer assertions robust to unrelated header
// changes and avoids asserting on the header at all.
vi.mock('./shared/components', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./shared/components')>();
  return { ...actual, Header: () => <div data-testid="header-stub" /> };
});

describe('footer sign-off', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
  });

  it('renders a curated quote with its source', () => {
    render(<App />);
    const quote = document.querySelector('.footer-quote');
    const rendered = quote?.textContent ?? '';
    const match = siteContent.footer.quotes.find(
      (item) => rendered.includes(item.text) && rendered.includes(item.source),
    );
    expect(match).toBeDefined();
    // The attribution is a caption, not a heading, and the decorative
    // quotation glyph is hidden from assistive technology.
    expect(quote?.querySelector('.footer-quote-glyph')).toHaveAttribute('aria-hidden', 'true');
  });

  it('picks the quote at random on each visit', () => {
    const quotes = siteContent.footer.quotes;
    // Force the first visit to the last quote in the pool.
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.999);
    const first = render(<App />);
    expect(document.querySelector('.footer-quote')).toHaveTextContent(quotes[quotes.length - 1].text);
    first.unmount();

    // A second visit with a different draw shows a different quote.
    random.mockReturnValue(0);
    render(<App />);
    expect(document.querySelector('.footer-quote')).toHaveTextContent(quotes[0].text);
    random.mockRestore();
  });

  it('never repeats the previous quote back to back', () => {
    const quotes = siteContent.footer.quotes;
    // Draw the same index twice: the no-repeat rule must step past it.
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    const first = render(<App />);
    const shown = quotes[0].text;
    expect(document.querySelector('.footer-quote')).toHaveTextContent(shown);
    first.unmount();

    render(<App />);
    const second = document.querySelector('.footer-quote')?.textContent ?? '';
    expect(second).not.toContain(shown);
    for (const quote of quotes) {
      if (second.includes(quote.text)) expect(quote.text).not.toBe(shown);
    }
    random.mockRestore();
  });

  it('keeps using the pool when storage is unavailable', () => {
    const quotes = siteContent.footer.quotes;
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Math, 'random').mockReturnValue(0.5);

    render(<App />);
    expect(document.querySelector('.footer-quote')).toHaveTextContent(
      quotes[Math.floor(0.5 * quotes.length)].text,
    );
    expect(getItem).toHaveBeenCalled();
    getItem.mockRestore();
    setItem.mockRestore();
    vi.restoreAllMocks();
  });
  it('renders the identity and return control', () => {
    render(<App />);
    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(siteContent.profile.name.toUpperCase());
    expect(footer).toHaveTextContent(siteContent.profile.location.toUpperCase());
    expect(footer).toHaveTextContent(siteContent.footer.backToTop);
  });

  it('gives the return control a specific accessible name and resolves its target', () => {
    render(<App />);
    const target = document.getElementById('top');
    expect(target).toHaveAttribute('tabindex', '-1');
    const link = screen.getByRole('link', { name: `${siteContent.profile.name}, ${siteContent.accessibility.backToTop}` });
    expect(link).toHaveAttribute('href', '#top');
    expect(document.querySelector(link.getAttribute('href')!)).toBe(target);
    const backTop = screen.getByRole('link', { name: siteContent.footer.backToTop });
    expect(backTop).toHaveAttribute('href', '#top');
  });

  it('keeps the quote pool long, unique, and fully attributed', () => {
    const quotes = siteContent.footer.quotes;
    // A short pool repeats too soon; 13 entries give a two-week rotation.
    expect(quotes.length).toBeGreaterThanOrEqual(13);

    const texts = quotes.map((quote) => quote.text.trim());
    expect(new Set(texts).size).toBe(texts.length);
    for (const quote of quotes) expect(quote.source.trim()).not.toBe('');

    // Keep each line within the sign-off's display budget.
    for (const text of texts) expect(text.length).toBeLessThanOrEqual(110);
  });
});
