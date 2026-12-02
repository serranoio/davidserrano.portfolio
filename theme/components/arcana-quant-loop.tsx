import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  arcanaQuantOverview,
  arcanaQuantReturns,
  arcanaQuantStages,
  DEFAULT_ARCANA_QUANT_STAGE,
  type ArcanaQuantMedia,
  type ArcanaQuantReturn,
  type ArcanaQuantStage,
  type ArcanaQuantStageId,
} from '../arcana-quant';
import { ArcanaDemoVideo } from './arcana-card';
import { arcanaOrdinal } from './arcana-ordinal';
import { prefersStillness } from './phoenix-sparks';
import './arcana-quant-loop.css';

/**
 * The map is an open ellipse of eight slots, clockwise from three o'clock; the top slot stays empty so the loop
 * reads from Observe (upper right) round to Live (upper left). Forward edges run along the ellipse; each return
 * curves inside it, back to the stage it returns to, its label inside the curve. Backtest's return to itself loops
 * outside. Units are viewBox units; HTML buttons sit on top by percentage.
 */
const VIEW = { width: 1000, height: 620 };
const CENTRE = { x: 500, y: 300 };
const RING = { x: 340, y: 250 };
const SLOT_DEGREES = 360 / 8;
/**
 * A node's estimated half-size in view units, for where edges leave it: its name, wrapped at about ten characters,
 * beside its ordinal and padding. The map is about 850-1024px wide, so a pixel is roughly 1-1.2 units.
 */
const NODE = { charWidth: 13, wrapAt: 10, chrome: 68, halfHeight: 30, margin: 10 };
/** A return's curve: how far toward the centre it bends, and where its label sits (scale from the centre). */
const RETURN_BEND = 0.6;
const RETURN_LABEL = 0.5;
/** The self-loop: how far out it starts, how far it reaches, how wide it is, and where its label sits. */
const SELF_LOOP = { start: 34, reach: 60, spread: 22, label: 96 };

type Point = { x: number; y: number };
type Selection = { kind: 'overview' } | { kind: 'stage'; id: ArcanaQuantStageId } | { kind: 'return'; index: number };

const _radians = (degrees: number) => (degrees * Math.PI) / 180;
const _fixed = (p: Point) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
const _curve = (start: Point, c1: Point, c2: Point, end: Point) => `M${_fixed(start)} C${_fixed(c1)} ${_fixed(c2)} ${_fixed(end)}`;

/** A point on the ellipse at `degrees`, scaled out from the centre by `scale`. */
function _onRing(degrees: number, scale = 1): Point {
  return { x: CENTRE.x + RING.x * scale * Math.cos(_radians(degrees)), y: CENTRE.y + RING.y * scale * Math.sin(_radians(degrees)) };
}

const STAGE_INDEX = new Map(arcanaQuantStages.map((stage, i) => [stage.id, i]));
const _index = (id: ArcanaQuantStageId) => STAGE_INDEX.get(id)!;
const _stage = (id: ArcanaQuantStageId) => arcanaQuantStages[_index(id)]!;
/** Stage i sits in slot i + 1: Observe at -45°, round to Live at 225°. */
const _angle = (id: ArcanaQuantStageId) => -90 + SLOT_DEGREES * (_index(id) + 1);

/** Whether a point lies clear of a node's box, with a margin. */
function _clearOf(id: ArcanaQuantStageId, p: Point) {
  const centre = _onRing(_angle(id));
  const halfWidth = (Math.min(_stage(id).name.length, NODE.wrapAt) * NODE.charWidth + NODE.chrome) / 2;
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
const RETURNS = arcanaQuantReturns.map((edge) => ({ ...edge, ..._returnGeometry(edge) }));
const _position = (p: Point) =>
  ({ '--arcana-loop-x': `${(p.x / VIEW.width) * 100}%`, '--arcana-loop-y': `${(p.y / VIEW.height) * 100}%` }) as CSSProperties;
const _returnsFrom = (id: ArcanaQuantStageId) => RETURNS.flatMap((edge, index) => (edge.from === id ? [{ edge, index }] : []));
const _returnText = (edge: ArcanaQuantReturn) => `${edge.label} → ${_stage(edge.to).name}`;
/** The narrow list's card for a stage; its chips jump here. */
const _cardId = (id: ArcanaQuantStageId) => `quant-stage-${id}`;
const PANEL_ID = 'arcana-loop-panel';

function LoopMedia({ media }: { media: ArcanaQuantMedia }) {
  return media.kind === 'video' ? (
    <ArcanaDemoVideo className="arcana-loop__media" src={media.src} poster={media.poster} label={media.label}
      playLabel={`Play: ${media.label}`} />
  ) : (
    <img className="arcana-loop__media" src={media.src} alt={media.alt} width={1280} height={720} loading="lazy"
      decoding="async" />
  );
}

function LoopFigure({ media, caption }: { media: readonly ArcanaQuantMedia[]; caption?: string }) {
  return (
    <figure className="arcana-loop__figure">
      {media.map((m) => <LoopMedia key={m.src} media={m} />)}
      {caption && <figcaption className="arcana-loop__caption">{caption}</figcaption>}
    </figure>
  );
}

/** A stage's words, command and screens; the wide panel and each narrow card both read it. */
function StageBody({ stage, heading, returns }: { stage: ArcanaQuantStage; heading: ReactNode; returns: ReactNode }) {
  return (
    <>
      <div className="arcana-loop__text">
        {heading}
        <p>{stage.text}</p>
        {stage.command && <code className="arcana-loop__command">{stage.command}</code>}
        {returns}
      </div>
      <LoopFigure media={stage.media} caption={stage.caption} />
    </>
  );
}

/** The returns that leave a stage, as chips. */
function ReturnChips({ stage, pressed, onSelect }: {
  stage: ArcanaQuantStage;
  pressed?: (index: number) => boolean;
  onSelect: (edge: ArcanaQuantReturn, index: number) => void;
}) {
  const returns = _returnsFrom(stage.id);
  if (returns.length === 0) return null;
  return (
    <ul className="arcana-loop__chips" aria-label={`Returns from ${stage.name}`}>
      {returns.map(({ edge, index }) => (
        <li key={index}>
          <button type="button" className="arcana-loop__chip" aria-pressed={pressed?.(index)}
            onClick={() => onSelect(edge, index)}>
            <span aria-hidden="true">↺ </span>{_returnText(edge)}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Wide screens: the loop as a map of buttons over its drawn edges, then the selection's detail. */
function LoopMap() {
  const [selection, setSelection] = useState<Selection>({ kind: 'stage', id: DEFAULT_ARCANA_QUANT_STAGE });
  const chosenReturn = selection.kind === 'return' ? RETURNS[selection.index]! : undefined;
  const selectedStage = selection.kind === 'stage' ? selection.id : chosenReturn?.to;
  const stage = selectedStage && _stage(selectedStage);
  const isReturn = (index: number) => selection.kind === 'return' && selection.index === index;
  const selectReturn = (_: ArcanaQuantReturn, index: number) => setSelection({ kind: 'return', index });

  return (
    <div className="arcana-loop__wide">
      <div className="arcana-loop__map">
        <svg className="arcana-loop__lines" viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} aria-hidden="true">
          <defs>
            {(['forward', 'return'] as const).map((kind) => (
              <marker key={kind} id={`arcana-loop-arrow-${kind}`} className={`arcana-loop__arrow--${kind}`}
                viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 z" />
              </marker>
            ))}
          </defs>
          {FORWARD.map((edge) => (
            <path key={edge.from} className="arcana-loop__forward" d={edge.d} markerEnd="url(#arcana-loop-arrow-forward)"
              data-lit={edge.from === selectedStage || edge.to === selectedStage || undefined} />
          ))}
          {RETURNS.map((edge, index) => (
            <path key={index} className="arcana-loop__return" d={edge.d} markerEnd="url(#arcana-loop-arrow-return)"
              data-lit={isReturn(index) || undefined} />
          ))}
        </svg>
        <div className="arcana-loop__buttons">
          <button type="button" className="arcana-loop__overview-toggle" style={_position(CENTRE)}
            aria-pressed={selection.kind === 'overview'} aria-controls={PANEL_ID}
            onClick={() => setSelection({ kind: 'overview' })}>
            <span className="arcana-kicker">Research loop</span>
            <span>Overview</span>
          </button>
          {arcanaQuantStages.map((s, i) => (
            <button key={s.id} type="button" className="arcana-loop__node" style={_position(_onRing(_angle(s.id)))}
              aria-pressed={s.id === selectedStage} aria-controls={PANEL_ID}
              data-return-end={chosenReturn && chosenReturn.from === s.id ? '' : undefined}
              onClick={() => setSelection({ kind: 'stage', id: s.id })}>
              <span className="arcana-loop__index">{arcanaOrdinal(i)}</span>
              <span>{s.name}</span>
            </button>
          ))}
          {RETURNS.map((edge, index) => (
            <button key={index} type="button" className="arcana-loop__return-label" data-anchor={edge.placement.anchor}
              style={_position(edge.placement.at)} aria-pressed={isReturn(index)} aria-controls={PANEL_ID}
              aria-label={`Return from ${_stage(edge.from).name}: ${_returnText(edge)}`}
              onClick={() => selectReturn(edge, index)}>
              {edge.label}
            </button>
          ))}
        </div>
      </div>

      <section id={PANEL_ID} className="arcana-loop__panel" aria-live="polite"
        key={selection.kind === 'return' ? `return-${selection.index}` : selectedStage ?? 'overview'}>
        {!stage ? (
          <div className="arcana-loop__overview">
            <div className="arcana-loop__text">
              <h3 className="arcana-loop__name">Overview</h3>
              <p>Seven stages, forward in green; six ways back, dashed in red. Select a stage or a return.</p>
            </div>
            <LoopFigure media={[arcanaQuantOverview.media]} caption={arcanaQuantOverview.caption} />
          </div>
        ) : (
          <div className="arcana-loop__detail">
            <StageBody stage={stage} returns={<ReturnChips stage={stage} pressed={isReturn} onSelect={selectReturn} />}
              heading={
                <>
                  {chosenReturn && (
                    <p className="arcana-loop__via">
                      <span className="arcana-kicker">Return</span>
                      <span>{_stage(chosenReturn.from).name} → {stage.name}: {chosenReturn.label}</span>
                    </p>
                  )}
                  <span className="arcana-kicker">{arcanaOrdinal(_index(stage.id))} / {arcanaOrdinal(arcanaQuantStages.length - 1)}</span>
                  <h3 className="arcana-loop__name">{stage.name}</h3>
                </>
              } />
          </div>
        )}
      </section>
    </div>
  );
}

/** Narrow screens: the loop as a rail of stage cards; each card's return chips jump back to their stage. */
function LoopList() {
  const cards = useRef<Partial<Record<ArcanaQuantStageId, HTMLElement | null>>>({});
  const jump = (edge: ArcanaQuantReturn) => {
    const card = cards.current[edge.to];
    if (!card) return;
    card.scrollIntoView({ behavior: prefersStillness() ? 'auto' : 'smooth', block: 'start' });
    card.focus({ preventScroll: true });
  };

  return (
    <div className="arcana-loop__narrow">
      <LoopFigure media={[arcanaQuantOverview.media]} caption={arcanaQuantOverview.caption} />
      <ol className="arcana-loop__list">
        {arcanaQuantStages.map((s, i) => (
          <li key={s.id} id={_cardId(s.id)} className="arcana-loop__card" tabIndex={-1}
            ref={(element) => { cards.current[s.id] = element; }}>
            <span className="arcana-loop__rail-node" aria-hidden="true">{arcanaOrdinal(i)}</span>
            <StageBody stage={s} heading={<h3 className="arcana-loop__name">{s.name}</h3>}
              returns={<ReturnChips stage={s} onSelect={jump} />} />
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The research loop: a map on wide screens, a list on narrow ones. CSS shows one; both read the same data. */
export function ArcanaQuantLoop() {
  return (
    <div className="arcana-loop">
      <LoopMap />
      <LoopList />
    </div>
  );
}
