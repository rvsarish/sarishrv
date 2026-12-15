import { useEffect } from 'react';

// ---------------------------------------------------------------------------
// useAnchorScroll — one smooth, accurate scroll for every in-page link
// ---------------------------------------------------------------------------

/**
 * Drives every same-page `#anchor` link through a single animation.
 *
 * Why not rely on native anchor scrolling?
 * - Sections carry a large top padding, so aligning the section border-box
 *   under the fixed header leaves a dead band and reads as "it stopped early".
 *   We align the section's *first content* instead.
 * - Layout can change while a jump is running (for example when the reader
 *   expands Earlier roles), so the destination is re-measured on every frame
 *   and the motion is adjusted in place.
 * - The mobile menu locks `body` while it is open, so the scroll waits for the
 *   menu to release the page.
 *
 * Reduced motion, history navigation, and the initial fragment jump use an
 * instant path to the exact same landing position.
 */

const HEADER_GAP = 24;
/** Used only when the header is absent (e.g. the print layout). */
const FALLBACK_HEADER = 96;
/** Close enough to call the animation settled. */
const SETTLE = 0.5;
/** Shortest and longest whole-journey duration. */
const MIN_DURATION = 480;
const MAX_DURATION = 950;
/** Per-frame approach to the eased ideal; ~3 frames of lag, so it reads smooth. */
const FOLLOW = 0.3;
/** Per-frame approach once the schedule is over and only the tail is left. */
const TAIL = 0.22;
/** Hard stop for the finishing glide, so a moving page cannot stall the run. */
const MAX_TAIL_FRAMES = 60;
/**
 * The fixed header animates 96px → 76px (78 → 68 on mobile) as the page
 * leaves the top, so a destination measured during that transition is
 * temporarily wrong. A run only finishes once the destination has held still
 * for this many frames.
 */
const SETTLE_FRAMES = 4;
/** Give the mobile menu ~half a second of frames to release the page. */
const MENU_WAIT_FRAMES = 30;
/**
 * An unexpected scroll this far from our own position came from the reader.
 * Wide enough to ignore a browser clamping a write against a shrinking
 * document, narrow enough that a scrollbar drag is always caught.
 */
const INTERRUPT_TOLERANCE = 16;

export type AnchorScrollMode = 'smooth' | 'instant';

export interface AnchorScrollOptions {
  /** `smooth` is downgraded to `instant` for reduced-motion visitors. */
  mode?: AnchorScrollMode;
  /** Reflect the destination in the address bar without reloading. */
  history?: boolean;
  /** Move focus to the destination (keyboard activation only). */
  focus?: boolean;
}

type StopReason = 'done' | 'superseded' | 'user';

interface ActiveRun {
  id: number;
  stop: (reason: StopReason) => void;
}

let activeRun: ActiveRun | null = null;
let runCounter = 0;
let focusCounter = 0;

const SCROLL_KEYS = new Set([
  'PageUp',
  'PageDown',
  'Home',
  'End',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  ' ',
  'Spacebar',
]);

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function currentHashId() {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw) return '';
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function headerOffset() {
  const header = document.querySelector<HTMLElement>('.site-header');
  const height = header ? header.getBoundingClientRect().height : FALLBACK_HEADER;
  return height + HEADER_GAP;
}

function paddingTopOf(element: HTMLElement) {
  const value = Number.parseFloat(window.getComputedStyle(element).paddingTop);
  return Number.isFinite(value) ? value : 0;
}

/**
 * The document-space y where `target` should come to rest: its first content
 * (past the section's own top padding) sits just below the fixed header,
 * clamped to the scrollable range.
 */
export function anchorDestination(target: HTMLElement): number {
  const rect = target.getBoundingClientRect();
  const top = rect.top + window.scrollY + paddingTopOf(target);
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  return Math.min(Math.max(0, top - headerOffset()), maxScroll);
}

/** `easeOutCubic`: immediate response, gentle landing. */
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * How long the whole journey should take: longer journeys read as one
 * movement, but the bounds keep a nav click responsive and never sluggish.
 */
function journeyTime(distance: number) {
  return Math.min(MAX_DURATION, Math.max(MIN_DURATION, distance * 0.34));
}

function syncHistory(target: HTMLElement) {
  if (!target.id) return;
  const url = `#${target.id}`;
  if (window.location.hash === url) {
    window.history.replaceState(window.history.state, '', url);
  } else {
    window.history.pushState(window.history.state, '', url);
  }
}

/**
 * Wait (briefly) for the mobile menu to drop `body.menu-open` before moving
 * the page. React closes the menu in an effect after the click, so the class
 * is still present in the click handler.
 */
function whenUnlocked(action: () => void, alive: () => boolean) {
  // The common case: the page is already scrollable, so start immediately and
  // do not spend a frame waiting for a lock that will never appear.
  if (!document.body.classList.contains('menu-open')) {
    if (alive()) action();
    return;
  }
  let attempts = 0;
  const tick = () => {
    if (!alive()) return;
    if (attempts < MENU_WAIT_FRAMES && document.body.classList.contains('menu-open')) {
      attempts += 1;
      window.requestAnimationFrame(tick);
      return;
    }
    action();
  };
  window.requestAnimationFrame(tick);
}

function focusDestination(target: HTMLElement) {
  const token = ++focusCounter;
  let attempts = 0;
  const tick = () => {
    if (token !== focusCounter) return;
    if (attempts < MENU_WAIT_FRAMES && document.body.classList.contains('menu-open')) {
      attempts += 1;
      window.requestAnimationFrame(tick);
      return;
    }
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  };
  window.requestAnimationFrame(tick);
}

export function cancelAnchorScroll() {
  activeRun?.stop('superseded');
}

/**
 * Scroll to `target`, measuring the landing position live while the document
 * can still change size.
 */
export function scrollToAnchor(target: HTMLElement, options: AnchorScrollOptions = {}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const mode: AnchorScrollMode = options.mode === 'instant' || prefersReducedMotion()
    ? 'instant'
    : 'smooth';

  // A new navigation supersedes the previous one.
  activeRun?.stop('superseded');
  const runId = ++runCounter;

  const root = document.documentElement;
  let frame = 0;
  let finished = false;
  let behaviorSet = false;
  let previousBehavior = '';
  let position = window.scrollY;
  // Where we last asked the browser to be; used to tell our own scroll events
  // apart from a reader dragging the scrollbar or flicking a trackpad.
  let expected = position;

  if (options.history) syncHistory(target);
  if (options.focus) focusDestination(target);

  // `html { scroll-behavior: smooth }` would turn every programmatic jump into
  // a competing native animation. Disable it inline for the duration.
  const setInstant = () => {
    if (behaviorSet) return;
    previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    behaviorSet = true;
  };
  const restoreBehavior = () => {
    if (!behaviorSet) return;
    root.style.scrollBehavior = previousBehavior;
    behaviorSet = false;
  };

  const moveTo = (top: number) => {
    expected = top;
    window.scrollTo({ top, behavior: 'auto' });
  };

  const onUserIntent = () => finish('user');
  const onScroll = () => {
    if (Math.abs(window.scrollY - expected) > INTERRUPT_TOLERANCE) finish('user');
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (SCROLL_KEYS.has(event.key)) finish('user');
  };
  const detachInterrupts = () => {
    window.removeEventListener('wheel', onUserIntent);
    window.removeEventListener('touchstart', onUserIntent);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('keydown', onKeyDown);
  };

  function finish(reason: StopReason) {
    if (finished) return;
    finished = true;
    if (frame) window.cancelAnimationFrame(frame);
    detachInterrupts();
    if (activeRun?.id === runId) activeRun = null;

    if (reason === 'done') {
      setInstant();
      const destination = anchorDestination(target);
      if (Math.abs(window.scrollY - destination) > SETTLE) moveTo(destination);
    }
    restoreBehavior();
  }

  function step(now: number) {
    if (finished || runCounter !== runId) return;
    // `startedAt === 0` is the "first frame" sentinel. Comparing a real
    // `performance.now()` against 0 would compute a finished schedule and turn
    // every navigation into a teleport.
    if (!startedAt) startedAt = now;

    const destination = anchorDestination(target);
    const progress = Math.min(1, (now - startedAt) / duration);

    if (progress < 1) {
      // Follow the eased ideal rather than a fixed plan: the header finishing
      // its collapse can still move the destination while we travel. The
      // filter absorbs those corrections instead of restarting the run, which
      // keeps the journey to its scheduled length.
      const ideal = from + (destination - from) * easeOut(progress);
      position += (ideal - position) * FOLLOW;
    } else {
      // Schedule complete: glide out whatever gap a late retarget left.
      position += (destination - position) * TAIL;
      tailFrames += 1;
    }

    // Clamp to the live scroll range; a shrinking document clamps for us, and
    // writing an out-of-range value would make the page snap on the next frame.
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    position = Math.max(0, Math.min(position, maxScroll));
    moveTo(position);

    // Only finish once the destination itself has stopped moving, otherwise
    // the page parks wherever the stale measurement pointed.
    if (destination === settledAt) {
      settleFrames += 1;
    } else {
      settledAt = destination;
      settleFrames = 0;
    }

    const arrived = progress >= 1
      && Math.abs(destination - position) <= SETTLE
      && settleFrames >= SETTLE_FRAMES;

    if (arrived || tailFrames > MAX_TAIL_FRAMES) {
      moveTo(anchorDestination(target));
      finish('done');
      return;
    }
    frame = window.requestAnimationFrame(step);
  }

  let from = window.scrollY;
  /** Timestamp of the first animated frame; 0 until that frame arrives. */
  let startedAt = 0;
  let duration = MIN_DURATION;
  let tailFrames = 0;
  let settledAt = Number.NaN;
  let settleFrames = 0;

  function begin() {
    if (finished || runCounter !== runId) return;
    from = window.scrollY;
    position = from;
    expected = from;

    const distance = Math.abs(anchorDestination(target) - from);
    duration = journeyTime(distance);

    if (mode === 'instant' || distance <= SETTLE) {
      setInstant();
      moveTo(anchorDestination(target));
      restoreBehavior();
      finish('done');
      return;
    }

    startedAt = 0;
    tailFrames = 0;
    settledAt = Number.NaN;
    settleFrames = 0;
    setInstant();
    window.addEventListener('wheel', onUserIntent, { passive: true });
    window.addEventListener('touchstart', onUserIntent, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    frame = window.requestAnimationFrame(step);
  }

  // Register before waiting so a second click can supersede this run.
  activeRun = { id: runId, stop: finish };
  whenUnlocked(begin, () => !finished && runCounter === runId);
}

/** Intercept same-page links for the whole document. */
export function useAnchorScroll() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href]');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || !href.startsWith('#') || href === '#') return;

      let id = href.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        // Keep the literal id when the fragment is not valid percent-encoding.
      }
      const target = document.getElementById(id);
      if (!target) return;

      event.preventDefault();
      scrollToAnchor(target, {
        mode: 'smooth',
        history: true,
        // `detail === 0` means the click came from the keyboard (Enter or the
        // skip link). Only then should focus follow the scroll.
        focus: event.detail === 0,
      });
    };

    const onPopState = () => {
      const id = currentHashId();
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      // Let the browser restore first, then land on the exact position.
      window.requestAnimationFrame(() => scrollToAnchor(target, { mode: 'instant' }));
    };

    document.addEventListener('click', onClick);
    window.addEventListener('popstate', onPopState);

    // Correct the browser's initial fragment jump, which uses its own (and
    // stale) header offset. Re-run after webfonts settle as well.
    let cancelled = false;
    const correctInitialHash = () => {
      if (cancelled) return;
      const id = currentHashId();
      if (!id) return;
      const target = document.getElementById(id);
      if (target) scrollToAnchor(target, { mode: 'instant' });
    };
    const frame = window.requestAnimationFrame(correctInitialHash);
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    fonts?.ready.then(correctInitialHash).catch(() => undefined);

    return () => {
      cancelled = true;
      document.removeEventListener('click', onClick);
      window.removeEventListener('popstate', onPopState);
      window.cancelAnimationFrame(frame);
      activeRun?.stop('superseded');
    };
  }, []);
}
