import { Suspense, lazy, useRef, useState } from 'react';
import type * as React from 'react';
import { siteContent } from '../data/data';
import { useReducedMotion } from '../shared/hooks';
import { Icon } from '../shared/components';

// Splitting the Canvas 2D module keeps it out of the first-page bundle.
const PrincipleCompass = lazy(() => import('../shared/PrincipleCompass'));

const workingPrinciples = siteContent.principles;
const compass = siteContent.hero.compass;

interface DragState {
  id: number;
  x: number;
  y: number;
  rotationX: number;
  rotationY: number;
  distance: number;
}

/**
 * The interactive working-principles dial. It lives in the Background
 * section, below the portrait and narrative, so the first screen stays
 * typographic and the dial reads as a full-width instrument panel.
 */
export function PrincipleStage() {
  const rotation = useRef({ x: 0.18, y: -0.35 });
  const drag = useRef<DragState | null>(null);
  const [pulse, setPulse] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [interacting, setInteracting] = useState(false);
  const reducedMotion = useReducedMotion();
  const activePrinciple = workingPrinciples[activeIndex];

  const advance = () => {
    setActiveIndex((index) => (index + 1) % workingPrinciples.length);
    setPulse((value) => value + 1);
  };

  const pointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !event.isPrimary || (event.target as Element).closest('button, a')) return;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      rotationX: rotation.current.x,
      rotationY: rotation.current.y,
      distance: 0,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setInteracting(true);
  };

  const pointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !drag.current || drag.current.id !== event.pointerId) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    drag.current.distance = Math.max(drag.current.distance, Math.hypot(dx, dy));
    rotation.current.y = drag.current.rotationY + dx * 0.006;
    rotation.current.x = Math.max(-0.8, Math.min(0.8, drag.current.rotationX + dy * 0.004));
  };

  const endInteraction = (event: React.PointerEvent<HTMLDivElement>, allowPulse: boolean) => {
    if (!drag.current || drag.current.id !== event.pointerId) return;
    if (allowPulse && drag.current.distance < 9) advance();
    drag.current = null;
    setInteracting(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const sceneKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) {
      event.preventDefault();
      advance();
      return;
    }
    if (reducedMotion || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft') rotation.current.y -= 0.14;
    if (event.key === 'ArrowRight') rotation.current.y += 0.14;
    if (event.key === 'ArrowUp') rotation.current.x = Math.max(-0.8, rotation.current.x - 0.1);
    if (event.key === 'ArrowDown') rotation.current.x = Math.min(0.8, rotation.current.x + 0.1);
  };

  return (
    <div className="story-stage" data-reveal>
      <div
        className={`scene-shell is-visible ${interacting ? 'is-interacting' : ''}`}
        tabIndex={0}
        role="group"
        aria-label={reducedMotion ? compass.reducedMotionShellLabel : compass.ariaLabel}
        onKeyDown={sceneKeyDown}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={(event) => endInteraction(event, true)}
        onPointerCancel={(event) => endInteraction(event, false)}
        onLostPointerCapture={(event) => endInteraction(event, false)}
      >
        <div className="scene-grid" aria-hidden="true" />
        <div className="scene-label scene-label-top"><span>{compass.heading}</span><span>{compass.code}</span></div>
        <Suspense fallback={<div className="compass-placeholder" aria-hidden="true" />}>
          <PrincipleCompass rotation={rotation} pulse={pulse} activeIndex={activeIndex} reducedMotion={reducedMotion} />
        </Suspense>
        <button
          type="button"
          className="scene-control"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={advance}
          aria-label={reducedMotion ? compass.reducedMotionAriaLabel : compass.advanceAriaLabel}
        >
          <Icon name="arrow" size={15} /> {compass.control}
        </button>
        <span className="sr-only" aria-live="polite">{pulse ? `${compass.announcementLead} ${activePrinciple.label}, ${activePrinciple.kicker.toLowerCase()}. Step ${activeIndex + 1} ${compass.announcementPositionSeparator} ${workingPrinciples.length}.` : ''}</span>
        <div className="scene-status"><span>0{activeIndex + 1}</span><strong>{activePrinciple.label.toUpperCase()}</strong></div>
      </div>
    </div>
  );
}

export default PrincipleStage;
