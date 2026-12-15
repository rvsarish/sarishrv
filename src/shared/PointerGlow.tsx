import { useEffect, useRef, useState } from 'react';
import { palette } from './palette';

/**
 * PointerGlow — a calm, precision cursor that replaces the pointer.
 *
 * Deliberately quiet: one crisp dot pinned exactly to the pointer (no lag,
 * so aim never suffers), a soft amber halo that trails it with gentle
 * inertia, a thin ring that fades in only over interactive elements, and a
 * single soft ripple on click. No rotation, no spin-up, nothing that
 * competes with reading or scrolling.
 *
 * The rAF loop parks itself as soon as the pointer rests and the halo has
 * settled, so an idle page costs nothing. Gated off for touch pointers
 * (coarse input), reduced-motion users, and environments without 2D canvas
 * support (including jsdom).
 */

/** Dot radius in CSS px — kept tiny so it reads as a precision point. */
const DOT_RADIUS = 3.2;
/** Halo radius in CSS px. */
const HALO_RADIUS = 20;
/** Interactive-target ring radius, and how far it grows on press. */
const RING_RADIUS = 24;
const RING_PRESS = 3;

const WHITE = palette.white;
const AMBER = palette.amber;

/** An #rrggbb palette entry as an `rgba()` string with the given alpha. */
const rgba = (hex: string, alpha: number) => {
  const value = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
};

/** A click ripple: position, size and age in seconds. */
interface Ripple {
  x: number;
  y: number;
  age: number;
}

export default function PointerGlow() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mediaRevision, setMediaRevision] = useState(0);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = window.matchMedia('(pointer: fine)');
    // Recreate the self-contained interaction when its media gates change.
    const update = () => setMediaRevision((value) => value + 1);
    motion.addEventListener('change', update);
    pointer.addEventListener('change', update);
    return () => {
      motion.removeEventListener('change', update);
      pointer.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    // Touch and reduced-motion users keep the plain native cursor.
    if (!finePointer.matches || reducedMotion.matches) return undefined;

    const context = canvas.getContext('2d');
    if (!context) return undefined;

    const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const position = { x: pointer.x, y: pointer.y };
    let hasPointer = false;
    let visible = 0;
    let targetHover = 0;
    let hover = 0;
    let targetPress = 0;
    let press = 0;
    let ripples: Ripple[] = [];
    let running = false;
    let frame = 0;
    let lastTime = 0;

    const INTERACTIVE =
      'a[href], button:not([disabled]), input, textarea, select, label, [role="button"], [role="tab"], [role="slider"], [role="checkbox"], summary, [tabindex]:not([tabindex="-1"])';

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (event: PointerEvent) => {
      // The dot tracks the pointer with no smoothing, so the visible point
      // is always exactly where the user is aiming.
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (!hasPointer) {
        hasPointer = true;
        position.x = pointer.x;
        position.y = pointer.y;
      }
      targetHover = (event.target as Element | null)?.closest?.(INTERACTIVE) ? 1 : 0;
      if (!running) start();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      targetPress = 1;
      ripples.push({ x: event.clientX, y: event.clientY, age: 0 });
      if (ripples.length > 3) ripples = ripples.slice(-3);
      if (!running) start();
    };

    const onPointerUp = () => {
      targetPress = 0;
    };

    const onLeave = () => {
      hasPointer = false;
      targetHover = 0;
      targetPress = 0;
      // A click without a preceding move still needs a frame to draw.
      if (!running && (visible > 0 || ripples.length > 0)) start();
    };

    const onVisibilityChange = () => {
      // Returning to the tab leaves the last frame stale; redraw it.
      if (!document.hidden && !reducedMotion.matches && !running) start();
    };

    /** Settle value toward target with frame-rate independent easing. */
    const ease = (current: number, target: number, dt: number, speed: number) =>
      current + (target - current) * Math.min(1, dt * speed);

    const frameStep = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000 || 0.016, 0.05);
      lastTime = time;

      context.clearRect(0, 0, window.innerWidth, window.innerHeight);

      if (document.hidden) {
        // Stop drawing while hidden; pointermove restarts the loop.
        running = false;
        return;
      }

      // The halo eases behind the pointer; the dot never does.
      position.x = ease(position.x, pointer.x, dt, 16);
      position.y = ease(position.y, pointer.y, dt, 16);
      visible = ease(visible, hasPointer ? 1 : 0, dt, 14);
      hover = ease(hover, targetHover, dt, 12);
      press = ease(press, targetPress, dt, 18);

      ripples = ripples.filter((ripple) => ripple.age < 0.5);
      for (const ripple of ripples) {
        ripple.age += dt;
        const progress = ripple.age / 0.5;
        context.globalAlpha = (1 - progress) * 0.4 * visible;
        context.strokeStyle = AMBER;
        context.lineWidth = 1;
        context.beginPath();
        context.arc(ripple.x, ripple.y, 5 + progress * 24, 0, Math.PI * 2);
        context.stroke();
      }

      // Soft halo — a radial wash of light, no hard edge.
      if (visible > 0.01) {
        const haloRadius = HALO_RADIUS * (1 + hover * 0.35);
        const gradient = context.createRadialGradient(
          position.x,
          position.y,
          HALO_RADIUS * 0.15,
          position.x,
          position.y,
          haloRadius,
        );
        gradient.addColorStop(0, rgba(AMBER, 0.16 * visible));
        gradient.addColorStop(0.65, rgba(AMBER, 0.06 * visible));
        gradient.addColorStop(1, rgba(AMBER, 0));
        context.globalAlpha = 1;
        context.fillStyle = gradient;
        context.beginPath();
        context.arc(position.x, position.y, haloRadius, 0, Math.PI * 2);
        context.fill();

        // White bloom — a tight soft white glow hugging the dot so the
        // pointer reads bright against the dark page. No hard edge.
        const bloomRadius = DOT_RADIUS * 4.5;
        const bloom = context.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          bloomRadius,
        );
        bloom.addColorStop(0, rgba(WHITE, 0.55 * visible));
        bloom.addColorStop(0.4, rgba(WHITE, 0.18 * visible));
        bloom.addColorStop(1, rgba(WHITE, 0));
        context.globalAlpha = 1;
        context.fillStyle = bloom;
        context.beginPath();
        context.arc(pointer.x, pointer.y, bloomRadius, 0, Math.PI * 2);
        context.fill();

        // Interactive ring — appears only over clickable targets.
        if (hover > 0.01) {
          context.globalAlpha = hover * visible * 0.55;
          context.strokeStyle = AMBER;
          context.lineWidth = 1;
          context.beginPath();
          context.arc(
            pointer.x,
            pointer.y,
            RING_RADIUS + press * RING_PRESS,
            0,
            Math.PI * 2,
          );
          context.stroke();
        }

        // Precision dot, pinned to the true pointer position.
        context.globalAlpha = visible;
        context.fillStyle = WHITE;
        context.beginPath();
        context.arc(pointer.x, pointer.y, DOT_RADIUS - press * 0.5, 0, Math.PI * 2);
        context.fill();
      }

      context.globalAlpha = 1;

      // Park once every value has settled and no ripple is in flight. The
      // canvas keeps its last frame, so a pointer resting mid-page costs no
      // frames at all; the next input restarts the loop.
      const settled =
        Math.abs(pointer.x - position.x) < 0.25 &&
        Math.abs(pointer.y - position.y) < 0.25 &&
        Math.abs(visible - (hasPointer ? 1 : 0)) < 0.01 &&
        Math.abs(hover - targetHover) < 0.01 &&
        Math.abs(press - targetPress) < 0.01 &&
        ripples.length === 0;
      if (settled) {
        running = false;
        return;
      }
      frame = window.requestAnimationFrame(frameStep);
    };

    const start = () => {
      if (running) return;
      running = true;
      lastTime = performance.now();
      frame = window.requestAnimationFrame(frameStep);
    };

    const hideCursor = () => document.body.classList.add('pointer-glow-active');
    const restoreCursor = () => document.body.classList.remove('pointer-glow-active');
    const pause = () => {
      running = false;
      window.cancelAnimationFrame(frame);
      context.clearRect(0, 0, canvas.width, canvas.height);
      restoreCursor();
    };

    const onMotionChange = () => {
      if (reducedMotion.matches) pause();
      else if (finePointer.matches) hideCursor();
    };
    const onPointerChange = () => {
      if (!finePointer.matches) pause();
      else if (!reducedMotion.matches) hideCursor();
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    document.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedMotion.addEventListener('change', onMotionChange);
    finePointer.addEventListener('change', onPointerChange);
    hideCursor();

    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotion.removeEventListener('change', onMotionChange);
      finePointer.removeEventListener('change', onPointerChange);
      restoreCursor();
    };
  }, [mediaRevision]);

  return <canvas ref={canvasRef} className="pointer-glow" aria-hidden="true" />;
}
