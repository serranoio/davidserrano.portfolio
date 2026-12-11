import type { CSSProperties } from 'react';
import {
  arcanaQuantReturns,
  arcanaQuantStages,
  type ArcanaQuantReturn,
  type ArcanaQuantStageId,
} from '../arcana-quant';
import { arcanaNumeral } from './arcana-ordinal';

/**
 * The map is an open ellipse of eight slots, clockwise from three o'clock; the top slot stays empty so the loop
 * reads from Observe (upper right) round to Live (upper left). Forward edges run along the ellipse; each return
 * curves inside it, back to the stage it returns to, its label inside the curve. Backtest's return to itself loops
 * outside. Units are viewBox units; HTML buttons sit on top by percentage.
 */
const VIEW = { width: 1000, height: 620 };
const CENTRE = { x: 500, y: 300 };
const RING = { x: 360, y: 250 };
const SLOT_DEGREES = 360 / 8;
/**
 * A node's estimated half-size in view units, for where edges leave it: its name, wrapped at about ten characters,
 * beside its ordinal and padding. The map is about 850-1024px wide, so a pixel is roughly 1-1.2 units.
 */
const NODE = { charWidth: 13, wrapAt: 10, chrome: 68, halfHeight: 30, margin: 10 };
/** A return's curve: how far toward the centre it bends, and where its label sits (scale from the centre). */
const RETURN_BEND = 0.62;
const RETURN_LABEL = 0.58;
/** The self-loop: how far out it starts, how far it reaches, how wide it is, and where its label sits. */
const SELF_LOOP = { start: 34, reach: 60, spread: 22, label: 96 };

type Point = { x: number; y: number };

const _radians = (degrees: number) => (degrees * Math.PI) / 180;
const _fixed = (p: Point) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
const _curve = (start: Point, c1: Point, c2: Point, end: Point) => `M${_fixed(start)} C${_fixed(c1)} ${_fixed(c2)} ${_fixed(end)}`;

/** A point on the ellipse at `degrees`, scaled out from the centre by `scale`. */
function _onRing(degrees: number, scale = 1): Point {
  return { x: CENTRE.x + RING.x * scale * Math.cos(_radians(degrees)), y: CENTRE.y + RING.y * scale * Math.sin(_radians(degrees)) };
}

const STAGE_INDEX = new Map(arcanaQuantStages.map((stage, i) => [stage.id, i]));
export const stageIndex = (id: ArcanaQuantStageId) => STAGE_INDEX.get(id)!;
export const stageOf = (id: ArcanaQuantStageId) => arcanaQuantStages[stageIndex(id)]!;
/** Stage i sits in slot i + 1: Observe at -45°, round to Live at 225°. */
const _angle = (id: ArcanaQuantStageId) => -90 + SLOT_DEGREES * (stageIndex(id) + 1);

/** Whether a point lies clear of a node's box, with a margin. */
function _clearOf(id: ArcanaQuantStageId, p: Point) {
  const centre = _onRing(_angle(id));
  const halfWidth = (Math.min(stageOf(id).name.length, NODE.wrapAt) * NODE.charWidth + NODE.chrome) / 2;
  return Math.abs(p.x - centre.x) > halfWidth + NODE.margin || Math.abs(p.y - centre.y) > NODE.halfHeight + NODE.margin;
}

/** Walk `step` from `start` until the point it gives is clear of the node's box. */
function _leave(id: ArcanaQuantStageId, start: number, step: number, at: (value: number) => Point) {
  let value = start;
  while (!_clearOf(id, at(value))) value += step;
  return value;
}

/** An SVG arc along the ellipse, clockwise from one angle to a later one. */
function _ringArc(from: number, to: number) {
  const large = to - from > 180 ? 1 : 0;
  return `M${_fixed(_onRing(from))} A${RING.x} ${RING.y} 0 ${large} 1 ${_fixed(_onRing(to))}`;
}

/** Where a label sits and which way its text runs from that point. */
type LabelAnchor = 'centre' | 'start' | 'end';

/** A return's dashed curve, from the stage it leaves to the one it returns to, and where its label sits. */
function _returnGeometry(edge: ArcanaQuantReturn): { d: string; placement: { at: Point; anchor: LabelAnchor } } {
  if (edge.from === edge.to) {
    const p = _onRing(_angle(edge.from));
    const length = Math.hypot(p.x - CENTRE.x, p.y - CENTRE.y);
    const u = { x: (p.x - CENTRE.x) / length, y: (p.y - CENTRE.y) / length }, v = { x: -u.y, y: u.x };
    const along = (d: number, side: number) => ({ x: p.x + u.x * d + v.x * side, y: p.y + u.y * d + v.y * side });
    const reach = SELF_LOOP.start + SELF_LOOP.reach;
    return {
      d: _curve(along(SELF_LOOP.start, SELF_LOOP.spread), along(reach, SELF_LOOP.spread * 2.2),
        along(reach, -SELF_LOOP.spread * 2.2), along(SELF_LOOP.start, -SELF_LOOP.spread)),
      placement: { at: along(SELF_LOOP.label, 0), anchor: u.x < 0 ? 'end' : 'start' },
    };
  }
  const from = _angle(edge.from), to = _angle(edge.to);
  // Each end leaves its node's box toward the centre, a little round the ring toward the other node.
  const fromAngle = from - 8, toAngle = to + 8;
  const start = _onRing(fromAngle, _leave(edge.from, 1, -0.01, (s) => _onRing(fromAngle, s)));
  const end = _onRing(toAngle, _leave(edge.to, 1, -0.01, (s) => _onRing(toAngle, s)));
  return {
    d: _curve(start, _onRing(from - 12, RETURN_BEND), _onRing(to + 12, RETURN_BEND), end),
    placement: { at: _onRing((from + to) / 2, RETURN_LABEL), anchor: 'centre' },
  };
}

const FORWARD = arcanaQuantStages.slice(1).map((stage, i) => {
  const from = arcanaQuantStages[i]!.id;
  const exit = _leave(from, _angle(from), 0.5, (a) => _onRing(a));
  const entry = _leave(stage.id, _angle(stage.id), -0.5, (a) => _onRing(a));
  return { from, to: stage.id, d: _ringArc(exit, entry) };
});
export const RETURNS = arcanaQuantReturns.map((edge) => ({ ...edge, ..._returnGeometry(edge) }));
const _position = (p: Point) =>
  ({ '--arcana-loop-x': `${(p.x / VIEW.width) * 100}%`, '--arcana-loop-y': `${(p.y / VIEW.height) * 100}%` }) as CSSProperties;

export const returnText = (edge: ArcanaQuantReturn) => `${edge.label} → ${stageOf(edge.to).name}`;

/** The edges: forward arcs along the ellipse, dashed returns inside it; the lit ones follow the reader. */
function LoopLines({ lit, litReturn, idPrefix }: { lit: ArcanaQuantStageId | null; litReturn: number | null; idPrefix: string }) {
  return (
    <svg className="arcana-loop__lines" viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} aria-hidden="true">
      <defs>
        {(['forward', 'return'] as const).map((kind) => (
          <marker key={kind} id={`${idPrefix}-arrow-${kind}`} className={`arcana-loop__arrow--${kind}`}
            viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" />
          </marker>
        ))}
      </defs>
      {FORWARD.map((edge) => (
        <path key={edge.from} className="arcana-loop__forward" d={edge.d} markerEnd={`url(#${idPrefix}-arrow-forward)`}
          data-lit={edge.from === lit || edge.to === lit || undefined} />
      ))}
      {RETURNS.map((edge, index) => (
        <path key={index} className="arcana-loop__return" d={edge.d} markerEnd={`url(#${idPrefix}-arrow-return)`}
          data-lit={litReturn === index || undefined} />
      ))}
    </svg>
  );
}

/** The whole loop, the stack's first card: every stage and return is a button that scrolls to its stage. */
export function LoopMap({ onStage, onReturn }: {
  onStage: (id: ArcanaQuantStageId) => void;
  onReturn: (index: number) => void;
}) {
  return (
    <div className="arcana-loop__map">
      <LoopLines lit={null} litReturn={null} idPrefix="arcana-loop-map" />
      <div className="arcana-loop__buttons">
        <p className="arcana-loop__centre" style={_position(CENTRE)}>
          <span className="arcana-kicker">Research loop</span>
          <span>Scroll to walk it</span>
        </p>
        {arcanaQuantStages.map((s, i) => (
          <button key={s.id} type="button" className="arcana-loop__node" style={_position(_onRing(_angle(s.id)))}
            onClick={() => onStage(s.id)}>
            <span className="arcana-loop__index">{arcanaNumeral(i)}</span>
            <span>{s.name}</span>
          </button>
        ))}
        {RETURNS.map((edge, index) => (
          <button key={index} type="button" className="arcana-loop__return-label" data-anchor={edge.placement.anchor}
            style={_position(edge.placement.at)}
            aria-label={`Return from ${stageOf(edge.from).name}: ${returnText(edge)}`}
            onClick={() => onReturn(index)}>
            {edge.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The loop in miniature, pinned while the stages pass: the stage in front is lit, and the return that led to it. */
export function LoopMiniMap({ lit, litReturn }: { lit: ArcanaQuantStageId | null; litReturn: number | null }) {
  return (
    <div className="arcana-loop__mini">
      <LoopLines lit={lit} litReturn={litReturn} idPrefix="arcana-loop-mini" />
      {arcanaQuantStages.map((s) => (
        <span key={s.id} className="arcana-loop__mini-node" style={_position(_onRing(_angle(s.id)))}
          data-lit={s.id === lit || undefined} />
      ))}
    </div>
  );
}
