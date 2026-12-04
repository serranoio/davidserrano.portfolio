import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import type { PhoenixPoint } from './phoenix-drawing';
import { PhoenixCoal } from './phoenix-ember';
import { PULSE_SECONDS, pulseAt, swellOf, type PulseMoment } from './phoenix-pulse';
import './phoenix-sparks.css';

/**
 * How the fire crosses the gap between the end of a thread and its words.
 * Where the thread is drawn the fire glides over the last of the way; where it
 * is not, the whole way is the heart's two beats.
 */
export type SparkPace = 'glide' | 'beat';

const GLIDE_MS_PER_PX = 1.8;
const SHORTEST_GLIDE_MS = 260;
const LONGEST_GLIDE_MS = 800;
const BEAT_MS_PER_PX = 2.6;
const LONGEST_BEAT_MS = 1600;
/** A gap this small is already crossed: the fire lands where the thread ends. */
const NO_GAP_PX = 6;
const FLIGHT_STEPS = 40;
const GLIDE_LIFT = 0.1;
const BEAT_LIFT = 0.16;
/** A kindled coal shrinks a little on its way; a gliding one keeps the size it ran the thread at. */
const LANDING_SCALE = 0.8;
const SPARK_GLOW = 2.6;

interface Spark {
  key: number;
  from: PhoenixPoint;
  to: PhoenixPoint;
  pace: SparkPace;
  onLand?: () => void;
}

export interface PhoenixSparksHandle {
  /**
   * Send fire from points on the screen to an element, which may be scrolling
   * into view as it flies. `onLand` runs once, when the first coal arrives.
   */
  send: (sources: readonly PhoenixPoint[], target: Element, onLand: () => void, pace?: SparkPace) => void;
}

export const prefersStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const _distance = ({ from, to }: Spark) => Math.hypot(to.x - from.x, to.y - from.y);

const _duration = (spark: Spark) => spark.pace === 'glide'
  ? Math.min(LONGEST_GLIDE_MS, Math.max(SHORTEST_GLIDE_MS, _distance(spark) * GLIDE_MS_PER_PX))
  : Math.min(LONGEST_BEAT_MS, Math.max(PULSE_SECONDS * 1000, _distance(spark) * BEAT_MS_PER_PX));

/** How far along and how swollen the coal is, a share `t` of the way through its flight. */
function _moment(pace: SparkPace, t: number): PulseMoment {
  if (pace === 'beat') return pulseAt(t * PULSE_SECONDS);
  const eased = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
  return { reach: eased, beat: 0 };
}

/** A rising arc from one point to another, as keyframes. Fire climbs before it lands. */
function _flightPath(spark: Spark): Keyframe[] {
  const { from, to, pace } = spark;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  // Bow the path sideways off its line, always towards the top of the page.
  const side = dx >= 0 ? 1 : -1;
  const lift = pace === 'glide' ? GLIDE_LIFT : BEAT_LIFT;
  const peak = { x: from.x + dx / 2 + dy * lift * side, y: from.y + dy / 2 - dx * lift * side };
  return Array.from({ length: FLIGHT_STEPS + 1 }, (_, step) => {
    const { reach: t, beat } = _moment(pace, step / FLIGHT_STEPS);
    const u = 1 - t;
    const x = u * u * from.x + 2 * u * t * peak.x + t * t * to.x;
    const y = u * u * from.y + 2 * u * t * peak.y + t * t * to.y;
    const shrink = pace === 'beat' ? (1 - LANDING_SCALE) * t : 0;
    const scale = (1 - shrink) * swellOf(beat);
    return {
      transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(3)})`,
      // A glide carries on a coal that is already alight; a beat kindles one.
      opacity: step === 0 && pace === 'beat' ? 0 : 1,
    };
  });
}

function SparkCoal({ spark, onDone }: { spark: Spark; onDone: (spark: Spark) => void }) {
  const coal = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const flight = coal.current?.animate(_flightPath(spark), { duration: _duration(spark), easing: 'linear', fill: 'both' });
    if (!flight) return undefined;
    flight.onfinish = () => onDone(spark);
    return () => flight.cancel();
    // A spark flies once, on the path it was born with.
  }, []);
  return <PhoenixCoal ref={coal} className="phoenix-spark" glow={SPARK_GLOW} />;
}

/**
 * The air between the bird and the words: the fire crosses it where a thread
 * stops short of them. It lies over the whole phoenix and moves with the
 * page, so a spark keeps its course while its section scrolls into view.
 */
export function PhoenixSparks({ ref }: { ref: Ref<PhoenixSparksHandle> }) {
  const air = useRef<HTMLDivElement>(null);
  const born = useRef(0);
  const [sparks, setSparks] = useState<readonly Spark[]>([]);

  useImperativeHandle(ref, () => ({
    send(sources, target, onLand, pace = 'glide') {
      if (!air.current || prefersStillness() || sources.length === 0) {
        onLand();
        return;
      }
      const origin = air.current.getBoundingClientRect();
      const landing = target.getBoundingClientRect();
      const to = { x: landing.left + landing.width / 2 - origin.left, y: landing.top + landing.height / 2 - origin.top };
      const run = sources.map((source, index): Spark => ({
        key: (born.current += 1),
        from: { x: source.x - origin.left, y: source.y - origin.top },
        to,
        pace,
        onLand: index === 0 ? onLand : undefined,
      }));
      if (pace === 'glide' && _distance(run[0]) < NO_GAP_PX) {
        onLand();
        return;
      }
      setSparks((flying) => [...flying, ...run]);
    },
  }), []);

  const land = (spark: Spark) => {
    spark.onLand?.();
    setSparks((flying) => flying.filter((other) => other.key !== spark.key));
  };

  return (
    <div ref={air} className="phoenix-sparks" aria-hidden="true">
      {sparks.map((spark) => <SparkCoal key={spark.key} spark={spark} onDone={land} />)}
    </div>
  );
}
