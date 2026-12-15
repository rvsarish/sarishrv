import { useEffect, useMemo, useRef, useState } from 'react';
import type * as React from 'react';
import { siteContent } from '../data/data';
import { useActiveSection } from '../shared/useActiveSection';
import type { IconName } from '../content';

// ---------------------------------------------------------------------------
// Icon — inline SVG icon set (lucide-style strokes)
// ---------------------------------------------------------------------------

const paths = {
  arrow: <><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></>,
  chevron: <path d="m8 10 4 4 4-4"/>,
  code: <><path d="m8 9-3 3 3 3"/><path d="m16 9 3 3-3 3"/><path d="m14 5-4 14"/></>,
  network: <><rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"/></>,
  map: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  github: <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3.3-.4 6.8-1.6 6.8-7.4A5.8 5.8 0 0 0 19.3 3 5.4 5.4 0 0 0 19.1 0S17.9-.4 15 1.5a13.4 13.4 0 0 0-7 0C5.1-.4 3.9 0 3.9 0a5.4 5.4 0 0 0-.2 3A5.8 5.8 0 0 0 2.2 7.1c0 5.8 3.5 7 6.8 7.4A4.8 4.8 0 0 0 8 18v4M8 19c-3 .9-3-1.5-4.2-2" transform="translate(1 1) scale(.88)"/>,
  linkedin: <><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4V8h4v2a5 5 0 0 1 2-2Z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
  phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.4 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.9 2.2Z"/>,
  leetcode: <path fill="currentColor" stroke="none" d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z"/>,
} satisfies Record<IconName, React.ReactNode>;


export interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
}

export function Icon({ name, size = 20, className = '' }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      data-icon={name}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// ExternalLink — anchor that always opens in a new tab, with icon + SR note
// ---------------------------------------------------------------------------

export interface ExternalLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
  icon?: IconName;
}

export function ExternalLink({ href, children, className = '', icon = 'arrow' }: ExternalLinkProps) {
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <Icon name={icon} size={18} />
      <span className="sr-only">{siteContent.accessibility.opensInNewTab}</span>
    </a>
  );
}

// ---------------------------------------------------------------------------
// CopyCard — contact card that copies its value to the clipboard
// ---------------------------------------------------------------------------

export interface CopyCardProps {
  icon: IconName;
  label: string;
  value: string;
}

export function CopyCard({ icon, label, value }: CopyCardProps) {
  const [status, setStatus] = useState<'copied' | 'failed' | null>(null);
  const timer = useRef(0);
  const title = label.split(' · ')[0];

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const fallbackCopy = () => {
    // Legacy fallback for contexts without the async Clipboard API (e.g.
    // insecure origins). execCommand is deprecated and may throw, so it must
    // not escape the click's promise as an unhandled rejection.
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    try {
      area.select();
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      area.remove();
      previousFocus?.focus({ preventScroll: true });
    }
  };

  const copy = async () => {
    let success: boolean;
    try {
      await navigator.clipboard.writeText(value);
      success = true;
    } catch {
      success = fallbackCopy();
    }
    setStatus(success ? 'copied' : 'failed');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus(null), 2000);
  };

  const announcement = status ? siteContent.accessibility[status] : '';

  return (
    <button
      type="button"
      className="contact-card contact-copy"
      onClick={copy}
      aria-label={`Copy ${title}: ${value}`}
    >
      <span className="contact-icon"><Icon name={icon} size={19} /></span>
      <div>
        {/* Keep the action hint out of the accessible name. The visible
            label and value remain part of the control's spoken name. */}
        <small>{announcement || label}</small>
        <span className="sr-only" role="status">{announcement}</span>
        <p>{value}</p>
      </div>
    </button>
  );
}

// ---------------------------------------------------------------------------
// TiltCard — pointer-tilted card with glow tracking
// ---------------------------------------------------------------------------

export interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  /** 'default' is a plain panel; 'note' is a darker, quieter card. */
  variant?: 'default' | 'note';
  /** Forwarded to the root element (e.g. data-reveal, style). */
  style?: React.CSSProperties;
  'data-reveal'?: boolean | '';
}

interface TiltPoint {
  x: number;
  y: number;
}

export function TiltCard({
  children,
  className = '',
  variant = 'default',
  style,
  'data-reveal': dataReveal,
}: TiltCardProps) {
  const card = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const pendingPoint = useRef<TiltPoint | null>(null);
  const canTilt = useRef(false);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => { canTilt.current = !motion.matches && hover.matches; };
    update();
    motion.addEventListener('change', update);
    hover.addEventListener('change', update);
    return () => {
      motion.removeEventListener('change', update);
      hover.removeEventListener('change', update);
      if (frame.current) window.cancelAnimationFrame(frame.current);
    };
  }, []);

  const handleMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!canTilt.current || event.pointerType === 'touch') return;
    pendingPoint.current = { x: event.clientX, y: event.clientY };
    if (frame.current) return;

    frame.current = window.requestAnimationFrame(() => {
      frame.current = 0;
      const element = card.current;
      const point = pendingPoint.current;
      if (!element || !point || !canTilt.current) return;
      const bounds = element.getBoundingClientRect();
      const x = (point.x - bounds.left) / Math.max(bounds.width, 1);
      const y = (point.y - bounds.top) / Math.max(bounds.height, 1);
      element.style.setProperty('--rotate-x', `${(0.5 - y) * 5}deg`);
      element.style.setProperty('--rotate-y', `${(x - 0.5) * 5}deg`);
      element.style.setProperty('--glow-x', `${x * 100}%`);
      element.style.setProperty('--glow-y', `${y * 100}%`);
    });
  };

  const reset = () => {
    if (frame.current) window.cancelAnimationFrame(frame.current);
    frame.current = 0;
    pendingPoint.current = null;
    card.current?.style.setProperty('--rotate-x', '0deg');
    card.current?.style.setProperty('--rotate-y', '0deg');
  };

  return (
    <div
      ref={card}
      className={`tilt-card ${variant === 'note' ? 'tilt-card--note' : ''} ${className}`}
      style={style}
      data-reveal={dataReveal}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
    >
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Header — site header with responsive nav, focus trap, and inert main
// ---------------------------------------------------------------------------

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const navigation = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      setScrolled(window.scrollY > 24);
      frame = 0;
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 901px)');
    const closeOnDesktop = () => {
      if (media.matches) setOpen(false);
    };
    media.addEventListener('change', closeOnDesktop);
    return () => media.removeEventListener('change', closeOnDesktop);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('menu-open', open);
    const main = document.querySelector('main');
    const footer = document.querySelector('footer');
    if (main) main.inert = open;
    if (footer) footer.inert = open;

    if (!open) return () => document.body.classList.remove('menu-open');

    // The mobile nav transitions from `visibility: hidden` to `visible`, and
    // an element that is still hidden cannot take focus. The visibility
    // change lands on the next frame after the class is applied, so wait two
    // frames before focusing the first link.
    let focusFrame = 0;
    let focusTimer = 0;
    const focusFirstLink = () => {
      focusFrame = window.requestAnimationFrame(() => {
        focusFrame = window.requestAnimationFrame(() => {
          navigation.current?.querySelector('a')?.focus();
        });
      });
    };
    focusFirstLink();
    // Safety net for browsers that coalesce or throttle rAF on a new paint.
    focusTimer = window.setTimeout(() => {
      const nav = navigation.current;
      if (nav && !nav.contains(document.activeElement)) nav.querySelector('a')?.focus();
    }, 60);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        menuButton.current?.focus({ preventScroll: true });
        return;
      }
      if (event.key !== 'Tab') return;
      const nav = navigation.current;
      if (!nav) return;
      const items: (HTMLElement | null)[] = [menuButton.current, ...nav.querySelectorAll<HTMLElement>('a[href]')];
      const first = items[0] ?? null;
      const last = items[items.length - 1] ?? null;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      window.clearTimeout(focusTimer);
      document.body.classList.remove('menu-open');
      document.removeEventListener('keydown', onKeyDown);
      if (main) main.inert = false;
      if (footer) footer.inert = false;
    };
  }, [open]);

  const activeId = useActiveSection(
    useMemo(() => ['top', ...siteContent.navigation.items.map((item) => item.id), 'contact'], []),
  );

  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <a className="brand" href="#top" aria-label={`${siteContent.profile.name}, ${siteContent.accessibility.home}`} onClick={() => setOpen(false)}>
        <span className="brand-mark">{siteContent.profile.monogram[0]}<span>/</span>{siteContent.profile.monogram[1]}</span>
        <span className="brand-name">{siteContent.profile.name}<small>{siteContent.profile.role}</small></span>
      </a>
      <button
        ref={menuButton}
        className={`menu-toggle ${open ? 'is-open' : ''}`}
        type="button"
        aria-label={siteContent.accessibility.toggleNavigation}
        aria-controls="main-navigation"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span /><span />
      </button>
      <nav ref={navigation} id="main-navigation" className={open ? 'is-open' : ''} aria-label={siteContent.accessibility.navigation}>
        <span className="nav-label" aria-hidden="true">INDEX</span>
        {siteContent.navigation.items.map((item, index) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={activeId === item.id ? 'is-active' : ''}
            aria-current={activeId === item.id ? 'location' : undefined}
            onClick={() => setOpen(false)}
          >
            <span className="nav-number">{String(index + 1).padStart(2, '0')}</span>
            {item.label}
          </a>
        ))}
        <a
          href="#contact"
          className={`nav-connect ${activeId === 'contact' ? 'is-active' : ''}`}
          aria-current={activeId === 'contact' ? 'location' : undefined}
          onClick={() => setOpen(false)}
        >
          {siteContent.navigation.contact} <Icon name="arrow" size={18} />
        </a>
      </nav>
    </header>
  );
}
