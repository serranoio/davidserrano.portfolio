import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  arcanaQuantOverview,
  arcanaQuantStages,
  type ArcanaQuantMedia,
  type ArcanaQuantStage,
  type ArcanaQuantStageId,
} from '../arcana-quant';
import { ArcanaDemoVideo } from './arcana-card';
import { arcanaNumeral } from './arcana-ordinal';
import { arcanaPaper } from './arcana-paper';
import { arcanaSigil } from './arcana-sigil';
import { LoopMap, RETURNS, returnText, stageIndex, stageOf } from './arcana-quant-map';
import { LoopNav } from './arcana-quant-nav';
import { useCardStack } from './arcana-quant-stack';
import './arcana-quant-loop.css';

/** Card 0 is the loop map; card i + 1 is stage i. */
const _card = (id: ArcanaQuantStageId) => stageIndex(id) + 1;

/** A return the reader followed: lit until they move on from the stage it led to. */
type Via = { index: number; arrived: boolean };

function LoopMedia({ media, resting }: { media: ArcanaQuantMedia; resting: boolean }) {
  if (media.kind === 'video') {
    return (
      <ArcanaDemoVideo className="arcana-loop__media" src={media.src} poster={media.poster} label={media.label}
        playLabel={`Play: ${media.label}`} resting={resting} />
    );
  }
  const img = (
    <img className="arcana-loop__media" src={media.src} alt={media.alt} width={media.width ?? 1280}
      height={media.height ?? 720} loading="lazy" decoding="async" />
  );
  if (!media.label) return img;
  return (
    <div className="arcana-loop__media-item">
      <span className="arcana-kicker arcana-loop__media-label">{media.label}</span>
      {img}
    </div>
  );
}

function LoopFigure({ media, caption, resting = false }: { media: readonly ArcanaQuantMedia[]; caption?: string; resting?: boolean }) {
  return (
    <figure className="arcana-loop__figure">
      {media.map((m) => <LoopMedia key={m.src} media={m} resting={resting} />)}
      {caption && <figcaption className="arcana-loop__caption">{caption}</figcaption>}
    </figure>
  );
}

/** The returns that leave a stage, as chips; each scrolls back to the stage it returns to. */
function ReturnChips({ stage, via, onReturn }: { stage: ArcanaQuantStage; via: Via | null; onReturn: (index: number) => void }) {
  const returns = RETURNS.flatMap((edge, index) => (edge.from === stage.id ? [{ edge, index }] : []));
  if (returns.length === 0) return null;
  return (
    <ul className="arcana-loop__chips" aria-label={`Returns from ${stage.name}`}>
      {returns.map(({ edge, index }) => (
        <li key={index}>
          <button type="button" className="arcana-loop__chip" aria-pressed={via?.index === index}
            onClick={() => onReturn(index)}>
            <span aria-hidden="true">↺ </span>{returnText(edge)}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The stage's still rose mark, the same one Arcana would draw for it. */
function StageSigil({ id }: { id: ArcanaQuantStageId }) {
  const sigil = arcanaSigil(id);
  return (
    <svg className="arcana-loop__sigil" viewBox={sigil.viewBox} aria-hidden="true" focusable="false">
      {sigil.seeds.map((seed, n) => (
        <circle key={n} className={seed.lit ? 'is-lit' : undefined} cx={seed.x} cy={seed.y} r={seed.r} />
      ))}
    </svg>
  );
}

function StageCard({ stage, index, via, resting, onReturn }: {
  stage: ArcanaQuantStage;
  index: number;
  via: Via | null;
  resting: boolean;
  onReturn: (index: number) => void;
}) {
  const arrivedBy = via && RETURNS[via.index]!.to === stage.id ? RETURNS[via.index]! : undefined;
  return (
    <Card label={stage.name} index={index + 1} returned={Boolean(arrivedBy)}>
      <span className="arcana-loop__numeral" aria-hidden="true">{arcanaNumeral(index)}</span>
      <div className="arcana-loop__text">
        {arrivedBy && (
          <p className="arcana-loop__via">
            <span className="arcana-kicker">Return</span>
            <span>{stageOf(arrivedBy.from).name} → {stage.name}: {arrivedBy.label}</span>
          </p>
        )}
        <p className="arcana-loop__head">
          <StageSigil id={stage.id} />
          <span className="arcana-kicker">{arcanaNumeral(index)} / {arcanaNumeral(arcanaQuantStages.length - 1)}</span>
        </p>
        <p className="arcana-loop__why">{stage.why}</p>
        <p>{stage.text}</p>
        <ReturnChips stage={stage} via={via} onReturn={onReturn} />
      </div>
      <LoopFigure media={stage.media} caption={stage.caption} resting={resting} />
      <h3 className="arcana-loop__name">{stage.name}</h3>
    </Card>
  );
}

function Card({ label, index, returned = false, children }: { label: string; index: number; returned?: boolean; children: ReactNode }) {
  return (
    <li className="arcana-loop__card" data-card={index} tabIndex={-1} aria-label={label}>
      <div className="arcana-loop__face arcana-paper" data-returned={returned || undefined} {...arcanaPaper}>{children}</div>
    </li>
  );
}

/**
 * The research loop as a stack of cards: the whole loop first, then one card per stage. Scrolling slides each card up
 * over the one before, which recedes behind it; a small pinned loop marks the stage in front.
 */
export function ArcanaQuantLoop() {
  const list = useRef<HTMLOListElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const { current, goTo } = useCardStack(list, probe);
  const [via, setVia] = useState<Via | null>(null);

  useEffect(() => {
    setVia((v) => {
      if (!v) return v;
      const arrived = current === _card(RETURNS[v.index]!.to);
      if (arrived) return v.arrived ? v : { ...v, arrived: true };
      return v.arrived ? null : v;
    });
  }, [current]);

  const followReturn = (index: number) => {
    setVia({ index, arrived: false });
    goTo(_card(RETURNS[index]!.to));
  };

  return (
    <div className="arcana-loop">
      <span ref={probe} className="arcana-loop__probe" aria-hidden="true" />
      <LoopNav current={current} litReturn={via?.index ?? null} onCard={goTo} />
      <ol ref={list} className="arcana-loop__stack">
        <Card label="The research loop" index={0}>
          <div className="arcana-loop__whole">
            <LoopMap onStage={(id) => goTo(_card(id))} onReturn={followReturn} />
            <ol className="arcana-loop__index-list" aria-label="Stages">
              {arcanaQuantStages.map((s, i) => (
                <li key={s.id}>
                  <button type="button" className="arcana-loop__index-link" onClick={() => goTo(i + 1)}>
                    <span className="arcana-loop__index">{arcanaNumeral(i)}</span>
                    <span>{s.name}</span>
                  </button>
                </li>
              ))}
            </ol>
            <LoopFigure media={[arcanaQuantOverview.media]} caption={arcanaQuantOverview.caption} />
          </div>
        </Card>
        {arcanaQuantStages.map((s, i) => (
          <StageCard key={s.id} stage={s} index={i} via={via} resting={current > i + 1} onReturn={followReturn} />
        ))}
      </ol>
    </div>
  );
}
