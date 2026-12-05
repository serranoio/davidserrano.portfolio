import { arcanaQuantStages } from '../arcana-quant';
import { arcanaNumeral } from './arcana-ordinal';
import { LoopMiniMap } from './arcana-quant-map';

/**
 * Pinned over the stack once the loop map is covered: the loop in miniature (wide screens), the stage in front, and a
 * dot per card that scrolls to it. Card 0 is the map; card i + 1 is stage i.
 */
export function LoopNav({ current, litReturn, onCard }: {
  current: number;
  litReturn: number | null;
  onCard: (index: number) => void;
}) {
  const stage = current > 0 ? arcanaQuantStages[current - 1] : undefined;
  return (
    <div className="arcana-loop__pin" data-shown={stage ? '' : undefined} aria-hidden={stage ? undefined : true}>
      <nav className="arcana-loop__nav" aria-label="Research loop stages">
        <LoopMiniMap lit={stage?.id ?? null} litReturn={litReturn} />
        <p className="arcana-loop__now" aria-live="polite">
          {stage && (
            <>
              <span className="arcana-kicker">{arcanaNumeral(current - 1)} / {arcanaNumeral(arcanaQuantStages.length - 1)}</span>
              <span className="arcana-loop__now-name">{stage.name}</span>
            </>
          )}
        </p>
        <ol className="arcana-loop__dots">
          <li>
            <button type="button" className="arcana-loop__dot" aria-label="The whole loop" tabIndex={stage ? 0 : -1}
              aria-current={current === 0 ? 'step' : undefined} onClick={() => onCard(0)}>
              <span aria-hidden="true">↺</span>
            </button>
          </li>
          {arcanaQuantStages.map((s, i) => (
            <li key={s.id}>
              <button type="button" className="arcana-loop__dot" aria-label={s.name} tabIndex={stage ? 0 : -1}
                aria-current={current === i + 1 ? 'step' : undefined} onClick={() => onCard(i + 1)}>
                {arcanaNumeral(i)}
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
