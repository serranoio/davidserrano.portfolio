import { useEffect, useImperativeHandle, useRef, type CSSProperties, type Ref } from 'react';
import type { PhoenixPathId } from '../engineering-profile';
import {
  PHOENIX_EYE, PHOENIX_HEART, PHOENIX_PARTS, PHOENIX_THREADS, PHOENIX_TOUCH,
  type PhoenixPoint, type TimedStroke,
} from './phoenix-drawing';
import { EmberCoal, EmberGradients, EmberHalo } from './phoenix-ember';
import { pulseAt, swellOf } from './phoenix-pulse';
import { prefersStillness } from './phoenix-sparks';
import './phoenix-figure.css';

/** Extra width on the reveal so the widest shade is never clipped. */
const REVEAL_MARGIN = 3;
/** Large enough for the coal to read as a heart, not a dot. */
const EMBER = { ...PHOENIX_HEART, r: 8 } as const;
const INK_REACH = 120;
const INKS = [...new Set(PHOENIX_PARTS.map((part) => part.id))];
const inkId = (part: string) => `phoenix-ink-${part}`;
/** The fire that runs along a thread: a coal the size of a spark in the air. */
const BEAD = { x: 0, y: 0, r: 3 } as const;
const BEAD_GLOW = 2.6;
/** Set on a thread while its fire runs; its burn then follows the fire, not the touch. */
const BURNT = '--phoenix-burnt';

/**
 * One stroke of the pen: the inked shape, shown through a mask that carries
 * its centreline. Written strokes draw themselves on load; a burning stroke
 * is uncovered only as far as its part is lit, so the fire runs along it.
 */
function Inked({ maskId, stroke, className, reversed, burning }: {
  maskId: string;
  stroke: TimedStroke;
  className?: string;
  /** Written from its far end back to its start. */
  reversed?: boolean;
  burning?: boolean;
}) {
  const timing = {
    '--pen-delay': `${stroke.delay.toFixed(2)}s`,
    '--pen-duration': `${stroke.duration.toFixed(2)}s`,
    '--pen-from': reversed ? -1 : 1,
  } as CSSProperties;
  return (
    <g className={className}>
      <mask id={maskId} maskUnits="userSpaceOnUse" x="-60" y="-80" width="420" height="500">
        <path className={burning ? 'phoenix-figure__fire' : 'phoenix-figure__pen'} d={stroke.centreline}
          pathLength={1} strokeWidth={stroke.width + REVEAL_MARGIN} style={burning ? undefined : timing} />
      </mask>
      <path d={stroke.outline} mask={`url(#${maskId})`} />
    </g>
  );
}

/** The hairline from a part to its words: faint gold at rest, ember as far as the part is lit. */
function Thread({ id, ref }: { id: PhoenixPathId; ref: Ref<SVGGElement> }) {
  const { reach, lodged, flown } = PHOENIX_THREADS[id];
  return (
    <g ref={ref} className="phoenix-figure__thread">
      {reach.map((stroke, index) => (
        <g key={index} className="phoenix-figure__reach">
          <Inked maskId={`phoenix-reach-${id}-${index}`} stroke={stroke} reversed={flown} className="phoenix-figure__faint" />
          <Inked maskId={`phoenix-burn-${id}-${index}`} stroke={stroke} burning className="phoenix-figure__burn" />
          <g className="phoenix-figure__bead">
            <EmberHalo {...BEAD} glow={BEAD_GLOW} />
            <EmberCoal {...BEAD} />
          </g>
        </g>
      ))}
      {lodged.map((stroke, index) => (
        <Inked key={index} maskId={`phoenix-lodged-${id}-${index}`} stroke={stroke} reversed={flown} className="phoenix-figure__lodged" />
      ))}
    </g>
  );
}

/** A click is a pointer event too; only a mouse can have been hovering first. */
const _isMouse = (event: { nativeEvent: Event }) => (event.nativeEvent as PointerEvent).pointerType === 'mouse';

const _shown = (element: Element | null) => !!element && getComputedStyle(element).display !== 'none';

export interface PhoenixFigureHandle {
  /**
   * Run a part's fire out along its thread, in two beats of the heart, leaving
   * the thread burning behind it. `onEnd` gets where on the screen the fire
   * left the drawing, and whether it ran: where the thread is not drawn, it
   * leaves at once from the thread's start. While that part's fire is already
   * running, it does nothing: the running fire lands for both.
   */
  pulse: (part: PhoenixPathId, onEnd: (ends: PhoenixPoint[], ran: boolean) => void) => void;
  /** Hand the thread's burn back to the touch, once the fire has landed. */
  release: (part: PhoenixPathId) => void;
}

/**
 * The phoenix, flourished with a pointed pen. Each stroke is a filled shape
 * with real thick-and-thin; a mask carrying its centreline is drawn on load,
 * so the bird appears to be written. The heart is the one warm point: an
 * ember that breathes, and tints the ink nearest to it. Each part is tied to
 * its words by a thread shaped by its own verse, and its fire runs out along
 * that thread when the part is touched.
 *
 * The head, the wings and the heart can be touched. Resting a pointer on one,
 * or pressing it, reports which part. A finger cannot hover, so its press is
 * told apart from a mouse's.
 */
export function PhoenixFigure({ onHover, onLeave, onPress, ref }: {
  onHover?: (part: PhoenixPathId) => void;
  onLeave?: (part: PhoenixPathId) => void;
  onPress?: (part: PhoenixPathId, hovering: boolean) => void;
  ref?: Ref<PhoenixFigureHandle>;
}) {
  const figure = useRef<SVGSVGElement>(null);
  const threads = useRef<Partial<Record<PhoenixPathId, SVGGElement | null>>>({});
  const running = useRef<Partial<Record<PhoenixPathId, number>>>({});

  useEffect(() => () => Object.values(running.current).forEach((frame) => cancelAnimationFrame(frame)), []);

  useImperativeHandle(ref, () => ({
    pulse(part, onEnd) {
      if (running.current[part] !== undefined) return;
      const thread = threads.current[part];
      const toScreen = figure.current?.getScreenCTM();
      if (!thread || !toScreen) {
        onEnd([], false);
        return;
      }
      const reaches = [...thread.querySelectorAll('.phoenix-figure__reach')];
      const tracks = reaches.map((reach) => reach.querySelector<SVGPathElement>('.phoenix-figure__fire')!);
      const beads = reaches.map((reach) => reach.querySelector<SVGGElement>('.phoenix-figure__bead')!);
      const lengths = tracks.map((track) => track.getTotalLength());
      const at = (index: number, reach: number) => tracks[index].getPointAtLength(lengths[index] * reach);
      const onScreen = (reach: number) => tracks.map((_, index) => {
        const point = at(index, reach).matrixTransform(toScreen);
        return { x: point.x, y: point.y };
      });
      if (prefersStillness() || !reaches.some(_shown)) {
        onEnd(onScreen(0), false);
        return;
      }
      thread.dataset.pulsing = '';
      thread.style.setProperty(BURNT, '0');
      const began = performance.now();
      const frame = (now: number) => {
        const { reach, beat } = pulseAt((now - began) / 1000);
        thread.style.setProperty(BURNT, reach.toFixed(4));
        beads.forEach((bead, index) => {
          const { x, y } = at(index, reach);
          bead.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${swellOf(beat).toFixed(3)})`);
        });
        if (reach < 1) {
          running.current[part] = requestAnimationFrame(frame);
          return;
        }
        delete running.current[part];
        delete thread.dataset.pulsing;
        onEnd(onScreen(1), true);
      };
      running.current[part] = requestAnimationFrame(frame);
    },
    release(part) {
      threads.current[part]?.style.removeProperty(BURNT);
    },
  }), []);

  return (
    <svg ref={figure} className="phoenix-figure" viewBox="0 0 300 400" role="presentation" aria-hidden="true">
      <defs>
        {INKS.map((part) => (
          <radialGradient key={part} id={inkId(part)} className={`phoenix-figure__ink phoenix-figure__ink--${part}`}
            gradientUnits="userSpaceOnUse" cx={PHOENIX_HEART.x} cy={PHOENIX_HEART.y} r={INK_REACH}>
            <stop className="phoenix-figure__ink-hot" offset="0" />
            <stop className="phoenix-figure__ink-warm" offset="0.3" />
            <stop className="phoenix-figure__ink-cool" offset="1" />
          </radialGradient>
        ))}
        <EmberGradients />
      </defs>
      <EmberHalo {...EMBER} />
      {PHOENIX_PARTS.map((part, partIndex) => (
        <g key={partIndex} className={`phoenix-figure__part phoenix-figure__part--${part.id}`} fill={`url(#${inkId(part.id)})`}>
          {part.strokes.map((stroke, strokeIndex) => (
            <Inked key={strokeIndex} maskId={`phoenix-stroke-${partIndex}-${strokeIndex}`} stroke={stroke} />
          ))}
          {part.id === 'mind' && (
            <circle className="phoenix-figure__eye" cx={PHOENIX_EYE.x} cy={PHOENIX_EYE.y} r="1.1" />
          )}
          {part.id !== 'ground' && <Thread id={part.id} ref={(thread) => { threads.current[part.id as PhoenixPathId] = thread; }} />}
        </g>
      ))}
      <EmberCoal {...EMBER} shape="heart" />
      {PHOENIX_TOUCH.map((touch) => (
        <g key={touch.id} className={`phoenix-figure__touch phoenix-figure__touch--${touch.id}`} 
          onPointerEnter={(event) => { if (_isMouse(event)) onHover?.(touch.id); }}
          onPointerLeave={() => onLeave?.(touch.id)}
          onClick={(event) => onPress?.(touch.id, _isMouse(event))}>
          {touch.shapes.map((shape) => <path key={shape} d={shape} />)}
        </g>
      ))}
    </svg>
  );
}
