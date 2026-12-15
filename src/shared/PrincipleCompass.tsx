import { useEffect, useRef } from 'react';
import { palette } from './palette';
import { siteContent } from '../data/data';

const workingPrinciples = siteContent.principles;

/**
 * PrincipleCompass — a radar/compass dial for how I work.
 *
 * An instrument in the site's instrument-panel language: concentric rings
 * rotating at different speeds, a sweeping scan beam that "searches",
 * blips that get acquired and then settle as learned dots around their
 * principle, and a needle that swings to the active principle. Drawn on
 * plain Canvas 2D — no WebGL, no dependencies.
 *
 * Props: drag/tap handlers in the Hero widget write `rotation`/`pulse`;
 * `reducedMotion` renders a static dial; the rAF loop parks when the
 * canvas leaves the viewport (IntersectionObserver).
 *
 * Geometry: the dial is sized to `min(width * 0.32, height * 0.36)` so
 * labels and the hub readout stay clear of the shell's corner HUD chips
 * and the bottom control.
 */

const TAU = Math.PI * 2;

const AMBER = palette.amber;
const AMBER_BRIGHT = palette.amberBright;
const CREAM = palette.cream;
const TRACE = palette.trace;
const LIVE = palette.live;
const MUTED_DIM = palette.mutedDim;
interface Blip {
  angle: number;
  radiusFactor: number;
  phase: number;
  station: number;
  acquired: boolean;
  acquiredAge: number;
}

interface Burst {
  age: number;
}

export interface PrincipleCompassProps {
  /** Drag rotation written by the hero shell (shared ref). */
  rotation: { current: { x: number; y: number } };
  /** Increments on tap/Enter — advances the needle to the next principle. */
  pulse: number;
  /** Selected principle; the parent labels and this canvas share one state. */
  activeIndex?: number;
  /** Static dial when the user prefers reduced motion. */
  reducedMotion: boolean;
}

/** Shortest-path angular interpolation. */
function angleLerp(current: number, target: number, t: number): number {
  const diff = (((target - current) % TAU) + Math.PI * 3) % TAU - Math.PI;
  return current + diff * t;
}

export default function PrincipleCompass({ rotation, pulse, activeIndex = 0, reducedMotion }: PrincipleCompassProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const blipsRef = useRef<Blip[]>([]);
  const learnedRef = useRef<number[]>(workingPrinciples.map(() => 0));
  const burstsRef = useRef<Burst[]>([]);
  const needleRef = useRef(-Math.PI / 2);
  const redrawRef = useRef<((time: number) => void) | null>(null);

  // Fire a signal burst on tap/Enter. Selection comes from activeIndex.
  useEffect(() => {
    if (pulse === 0) return;
    burstsRef.current.push({ age: 0 });
    if (reducedMotion) redrawRef.current?.(performance.now());
  }, [pulse, reducedMotion]);

  // Canvas sizing + animation loop.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const context = canvas.getContext('2d');
    if (!context) return undefined;

    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (time: number) => {
      const cx = width / 2;
      const cy = height / 2 + rotation.current.x * 8;
      const radius = Math.min(width * 0.32, height * 0.36);
      const dial = rotation.current.y;
      const sweep = reducedMotion ? -Math.PI / 2 : (time / 1000) * 0.85;
      const stageIndex = activeIndex;

      context.clearRect(0, 0, width, height);

      // --- Rotating rings (each at its own speed) ---
      const rings = [
        { r: 1.0, speed: 0.05, dash: [] as number[], alpha: 0.5, color: MUTED_DIM },
        { r: 0.84, speed: -0.11, dash: [2, 7], alpha: 0.55, color: TRACE },
        { r: 0.64, speed: 0.17, dash: [] as number[], alpha: 0.35, color: MUTED_DIM },
        { r: 0.44, speed: -0.23, dash: [1, 5], alpha: 0.5, color: MUTED_DIM },
      ];
      for (const ring of rings) {
        context.save();
        context.translate(cx, cy);
        context.rotate(dial + (reducedMotion ? 0 : (time / 1000) * ring.speed));
        context.strokeStyle = ring.color;
        context.globalAlpha = ring.alpha;
        context.lineWidth = 1;
        context.setLineDash(ring.dash);
        context.beginPath();
        context.arc(0, 0, radius * ring.r, 0, TAU);
        context.stroke();
        context.setLineDash([]);
        context.restore();
      }

      // --- Outer bezel with tick marks ---
      context.save();
      context.translate(cx, cy);
      context.rotate(dial);
      for (let tick = 0; tick < 72; tick += 1) {
        const angle = (tick / 72) * TAU;
        const major = tick % 18 === 0;
        const inner = radius * (major ? 0.955 : 0.975);
        context.strokeStyle = major ? AMBER : MUTED_DIM;
        context.globalAlpha = major ? 0.75 : 0.4;
        context.lineWidth = major ? 1.6 : 1;
        context.beginPath();
        context.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
        context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
        context.stroke();
      }
      context.restore();

      // --- Search sweep: trailing wedge, "scanning" ---
      if (!reducedMotion) {
        for (let trail = 0; trail < 14; trail += 1) {
          const start = sweep - trail * 0.052;
          const end = start - 0.052;
          context.globalAlpha = 0.13 * (1 - trail / 14);
          context.fillStyle = TRACE;
          context.beginPath();
          context.moveTo(cx, cy);
          context.arc(cx, cy, radius * 0.92, end, start);
          context.closePath();
          context.fill();
        }
        context.globalAlpha = 0.75;
        context.strokeStyle = TRACE;
        context.lineWidth = 1.2;
        context.beginPath();
        context.moveTo(cx, cy);
        context.lineTo(cx + Math.cos(sweep) * radius * 0.92, cy + Math.sin(sweep) * radius * 0.92);
        context.stroke();
      }

      // --- Principle stations + learned dots ---
      const stageCount = workingPrinciples.length;
      const stationAngles: number[] = [];
      for (let index = 0; index < stageCount; index += 1) {
        const angle = dial - Math.PI / 2 + (index / stageCount) * TAU;
        const sx = cx + Math.cos(angle) * radius * 0.64;
        stationAngles.push(angle);
        const sy = cy + Math.sin(angle) * radius * 0.64;
        const isStageActive = index === stageIndex;

        // Station node.
        context.globalAlpha = isStageActive ? 1 : 0.75;
        context.fillStyle = isStageActive ? AMBER : CREAM;
        context.beginPath();
        context.arc(sx, sy, isStageActive ? 5 : 3.2, 0, TAU);
        context.fill();
        if (isStageActive) {
          context.globalAlpha = 0.35;
          context.strokeStyle = AMBER_BRIGHT;
          context.lineWidth = 1.4;
          context.beginPath();
          context.arc(sx, sy, 10, 0, TAU);
          context.stroke();
        }

        // Learned dots accumulate around the station.
        const learned = learnedRef.current[index] ?? 0;
        for (let dot = 0; dot < learned; dot += 1) {
          const dotAngle = angle + Math.PI + (dot - learned / 2) * 0.2;
          context.globalAlpha = 0.85;
          context.fillStyle = LIVE;
          context.beginPath();
          context.arc(
            sx + Math.cos(dotAngle) * 13,
            sy + Math.sin(dotAngle) * 13,
            1.5,
            0,
            TAU,
          );
          context.fill();
        }

        // Station number only — the active principle's full name lives in
        // the hub readout below, so rotating labels can never collide with
        // the shell's fixed corner HUD chips.
        const labelX = cx + Math.cos(angle) * radius * 0.79;
        const labelY = cy + Math.sin(angle) * radius * 0.79;
        context.globalAlpha = isStageActive ? 0.95 : 0.55;
        context.fillStyle = isStageActive ? AMBER_BRIGHT : MUTED_DIM;
        context.font = '9px "DM Mono", monospace';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(`0${index + 1}`, labelX, labelY);
      }

      // --- Blips: searching → acquired → learned ---
      const sweepAngle = ((sweep % TAU) + TAU) % TAU;
      for (const blip of blipsRef.current) {
        const blipAngle = ((blip.angle % TAU) + TAU) % TAU;
        const difference = Math.abs(
          ((sweepAngle - blipAngle + Math.PI * 3) % TAU) - Math.PI,
        );
        if (!blip.acquired && !reducedMotion && difference < 0.07) {
          blip.acquired = true;
          blip.acquiredAge = 0;
        }

        const wobble = reducedMotion ? 0 : Math.sin(time / 700 + blip.phase) * 5;
        const blipRadius = radius * blip.radiusFactor + wobble;
        const bx = cx + Math.cos(blip.angle) * blipRadius;
        const by = cy + Math.sin(blip.angle) * blipRadius;
        context.globalAlpha = blip.acquired ? 0.95 : 0.55;
        context.fillStyle = blip.acquired ? LIVE : CREAM;
        context.beginPath();
        context.arc(bx, by, blip.acquired ? 2.4 : 1.8, 0, TAU);
        context.fill();
        if (blip.acquired) {
          context.globalAlpha = 0.4;
          context.strokeStyle = LIVE;
          context.lineWidth = 1;
          context.beginPath();
          context.arc(bx, by, 5 + blip.acquiredAge * 7, 0, TAU);
          context.stroke();
        }
      }

      // Needle tracks the actual selected station, not just compass rotation.
      const needleTarget = stationAngles[stageIndex] ?? -Math.PI / 2;
      needleRef.current = reducedMotion
        ? needleTarget
        : angleLerp(needleRef.current, needleTarget, 0.06);
      const needleLength = radius * 0.58;
      const tail = radius * 0.12;
      context.save();
      context.translate(cx, cy);
      context.rotate(needleRef.current);
      context.globalAlpha = 0.95;
      context.fillStyle = AMBER;
      context.beginPath();
      context.moveTo(needleLength, 0);
      context.lineTo(-tail, -1.8);
      context.lineTo(-tail, 1.8);
      context.closePath();
      context.fill();
      context.globalAlpha = 0.3;
      context.fillStyle = AMBER_BRIGHT;
      context.beginPath();
      context.moveTo(-tail, 0);
      context.lineTo(-needleLength * 0.55, -1);
      context.lineTo(-needleLength * 0.55, 1);
      context.closePath();
      context.fill();
      context.restore();

      // --- Hub + current principle readout (dark backing for legibility) ---
      context.globalAlpha = 0.9;
      context.strokeStyle = CREAM;
      context.lineWidth = 1;
      context.beginPath();
      context.arc(cx, cy, 11,  0, TAU);
      context.stroke();
      context.globalAlpha = 1;
      context.fillStyle = AMBER_BRIGHT;
      context.beginPath();
      context.arc(cx, cy, 2.6, 0, TAU);
      context.fill();

      // Named principles live in the hero footer, not on top of the portrait.
      // --- Burst rings (tap feedback) ---
      for (const burst of burstsRef.current) {
        const t = burst.age / 0.9;
        context.globalAlpha = (1 - t) * 0.6;
        context.strokeStyle = AMBER_BRIGHT;
        context.lineWidth = 1.6;
        context.beginPath();
        context.arc(cx, cy, 14 + t * radius * 0.85, 0, TAU);
        context.stroke();
      }

      context.globalAlpha = 1;
    };

    redrawRef.current = drawFrame;

    // --- Blip spawning + bookkeeping ---
    let spawnAccumulator = 0;
    let lastTime = 0;
    let frame = 0;

    const step = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000 || 0.016, 0.05);
      lastTime = time;

      spawnAccumulator += dt;
      if (spawnAccumulator > 0.75 && blipsRef.current.length < 14) {
        spawnAccumulator = 0;
        const angle = Math.random() * TAU;
        const station = Math.floor(
          (((angle + Math.PI / 2) % TAU + TAU) % TAU) / (TAU / workingPrinciples.length),
        ) % workingPrinciples.length;
        blipsRef.current.push({
          angle,
          radiusFactor: 0.3 + Math.random() * 0.5,
          phase: Math.random() * TAU,
          station,
          acquired: false,
          acquiredAge: 0,
        });
      }

      for (const blip of blipsRef.current) {
        if (blip.acquired) {
          blip.acquiredAge += dt;
          if (blip.acquiredAge > 1.3) {
            const learned = learnedRef.current;
            learned[blip.station] = Math.min(8, (learned[blip.station] ?? 0) + 1);
          }
        }
      }
      blipsRef.current = blipsRef.current.filter(
        (blip) => !(blip.acquired && blip.acquiredAge > 1.3),
      );
      for (const burst of burstsRef.current) burst.age += dt;
      burstsRef.current = burstsRef.current.filter((burst) => burst.age < 0.9);

      drawFrame(time);
      frame = window.requestAnimationFrame(step);
    };

    const start = () => {
      running = true;
      lastTime = performance.now();
      frame = window.requestAnimationFrame(step);
    };

    resize();
    drawFrame(performance.now());

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        resize();
        drawFrame(performance.now());
      });
      observer.observe(canvas);
    } else {
      window.addEventListener('resize', resize);
    }

    // Park the animation loop when the canvas is off-screen or the tab is
    // hidden; restart when it returns.
    let inView = typeof IntersectionObserver === 'undefined';
    let pageVisible = !document.hidden;
    let running = false;
    const sync = () => {
      const shouldRun = inView && pageVisible && !reducedMotion;
      if (shouldRun && !running) start();
      else if (!shouldRun && running) {
        window.cancelAnimationFrame(frame);
        running = false;
      }
    };
    const viewObserver = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => {
          inView = entry.isIntersecting;
          sync();
        }, { rootMargin: '180px' })
      : undefined;
    viewObserver?.observe(canvas);
    const onVisibility = () => {
      pageVisible = !document.hidden;
      sync();
    };
    document.addEventListener('visibilitychange', onVisibility);

    // One owner starts the loop, including the no-observer fallback.
    sync();

    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      viewObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', resize);
      redrawRef.current = null;
    };
  }, [activeIndex, reducedMotion, rotation]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`${siteContent.hero.compass.canvasDescription} Principles: ${workingPrinciples.map(({ label }) => label.toLowerCase()).join(', ')}. Current principle: ${workingPrinciples[activeIndex]?.label ?? workingPrinciples[0].label}, ${workingPrinciples[activeIndex]?.kicker ?? workingPrinciples[0].kicker}.`}
    />
  );
}
