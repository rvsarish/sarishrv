import { useEffect, useState } from 'react';
import { siteContent } from '../data/data';

// ---------------------------------------------------------------------------
// useReducedMotion — tracks the prefers-reduced-motion media query
// ---------------------------------------------------------------------------

export function useReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();

    if (media.addEventListener) media.addEventListener('change', update);
    else media.addListener(update);

    return () => {
      if (media.removeEventListener) media.removeEventListener('change', update);
      else media.removeListener(update);
    };
  }, []);

  return reducedMotion;
}

// ---------------------------------------------------------------------------
// useScrollReveal — reveals [data-reveal] elements as they enter the viewport
// ---------------------------------------------------------------------------

/**
 * Reveal `[data-reveal]` elements when they enter the viewport.
 * Falls back to showing everything immediately when reduced motion is
 * preferred or IntersectionObserver is unavailable.
 */
export function useScrollReveal() {
  useEffect(() => {
    const elements = document.querySelectorAll('[data-reveal]');
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
      || !('IntersectionObserver' in window)
    ) {
      elements.forEach((element) => element.classList.add('is-visible'));
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px' },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
}

// ---------------------------------------------------------------------------
// useSignoffQuote — a different flourish on every visit
// ---------------------------------------------------------------------------

const QUOTE_KEY = 'signoff:last-quote';

function readLastIndex(length: number) {
  try {
    const raw = window.sessionStorage.getItem(QUOTE_KEY);
    if (raw === null) return null;
    const index = Number.parseInt(raw, 10);
    return Number.isInteger(index) && index >= 0 && index < length ? index : null;
  } catch {
    return null;
  }
}

function writeLastIndex(index: number) {
  try {
    window.sessionStorage.setItem(QUOTE_KEY, String(index));
  } catch {
    // Private mode or a blocked storage partition: randomness still applies.
  }
}

/**
 * Choose a quote index at random, never repeating the one shown last.
 *
 * The previous index is persisted for the tab so a reload feels fresh instead
 * of landing on the same line twice in a row.
 */
export function pickQuoteIndex(
  length: number,
  previous: number | null,
  random: () => number = Math.random,
): number {
  if (length <= 0) return 0;
  const pick = Math.min(length - 1, Math.max(0, Math.floor(random() * length)));
  if (previous === null || length === 1 || pick !== previous) return pick;
  // Step past the repeat. The offset must stay within 1..length-1: a full
  // cycle would land back on the same quote, so clamp the draw.
  const offset = 1 + Math.min(length - 2, Math.floor(random() * (length - 1)));
  return (previous + offset) % length;
}

export function useSignoffQuote() {
  const quotes = siteContent.footer.quotes;
  const [index] = useState(() => pickQuoteIndex(quotes.length, readLastIndex(quotes.length)));

  useEffect(() => {
    writeLastIndex(index);
  }, [index]);

  return quotes[index] ?? quotes[0];
}
