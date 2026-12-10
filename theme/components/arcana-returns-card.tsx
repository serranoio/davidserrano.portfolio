import { useId, useMemo, useState, type PointerEvent } from 'react';
import rawSnapshot from '../data/arcana-returns.json';
import {
  formatMaxDrawdown,
  formatSignedPercent,
  formatSignedUsd,
  returnTone,
  type NightlyCapitalFlow,
  type NightlyReturnPoint,
  type NightlyReturnsSnapshot,
} from '../data/arcana-returns';
import { arcanaPaper } from './arcana-paper';
import './arcana-returns-card.css';

const SNAPSHOT = rawSnapshot as NightlyReturnsSnapshot;

const CHART_WIDTH = 640;
const CHART_HEIGHT_ACCOUNT = 180;
const CHART_HEIGHT_HYPOTHESIS = 112;
const PAD = { top: 14, right: 12, bottom: 22, left: 52 };

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'America/Los_Angeles',
  }).format(d);
}

function formatHoverTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Los_Angeles',
    timeZoneName: 'short',
  }).format(d);
}

interface SteppedNetReturnGraphProps {
  points: readonly NightlyReturnPoint[];
  capitalFlows?: readonly NightlyCapitalFlow[];
  netReturnPercent: number;
  realizedNetProfitMicros: number;
  maxDrawdownPercent: number;
  height: number;
  label: string;
}

function SteppedNetReturnGraph({
  points,
  capitalFlows = [],
  netReturnPercent,
  realizedNetProfitMicros,
  maxDrawdownPercent,
  height,
  label,
}: SteppedNetReturnGraphProps) {
  const uid = useId().replace(/:/g, '');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const geometry = useMemo(() => {
    if (points.length < 2) return null;
    const times = points.map((p) => Date.parse(p.at));
    const minT = times[0]!;
    const maxT = Math.max(times[times.length - 1]!, minT + 1);
    let minY = 0;
    let maxY = 0;
    for (const p of points) {
      if (p.netReturnPercent < minY) minY = p.netReturnPercent;
      if (p.netReturnPercent > maxY) maxY = p.netReturnPercent;
    }
    const maxAbs = Math.max(Math.abs(minY), Math.abs(maxY));
    const topY = maxY > 0 ? maxY * 1.12 : maxAbs === 0 ? 1 : 0;
    const botY = minY < 0 ? minY * 1.12 : 0;
    const spanY = Math.max(topY - botY, 0.01);
    const innerW = CHART_WIDTH - PAD.left - PAD.right;
    const innerH = height - PAD.top - PAD.bottom;

    const xOf = (t: number) => PAD.left + ((t - minT) / (maxT - minT)) * innerW;
    const yOf = (v: number) => PAD.top + ((topY - v) / spanY) * innerH;
    const zeroY = yOf(0);

    const coords = points.map((p, i) => ({
      x: xOf(times[i]!),
      y: yOf(p.netReturnPercent),
      point: p,
      t: times[i]!,
    }));

    // Horizontal-then-vertical stepped path matching Arcana's uPlot stepped({ align: 1 }).
    let line = `M ${coords[0]!.x.toFixed(2)} ${coords[0]!.y.toFixed(2)}`;
    for (let i = 1; i < coords.length; i++) {
      const curr = coords[i]!;
      line += ` H ${curr.x.toFixed(2)} V ${curr.y.toFixed(2)}`;
    }
    const last = coords[coords.length - 1]!;
    const area = `${line} V ${zeroY.toFixed(2)} H ${coords[0]!.x.toFixed(2)} Z`;

    const flowMarkers = capitalFlows.map((flow) => ({
      ...flow,
      x: xOf(Math.min(maxT, Math.max(minT, Date.parse(flow.at)))),
    }));

    const yTicks =
      maxAbs === 0
        ? [0]
        : [topY / 1.12, 0, botY / 1.12].filter(
            (v, i, arr) => arr.findIndex((o) => Math.abs(o - v) < 0.005) === i,
          );

    return {
      coords,
      line,
      area,
      zeroY,
      last,
      minT,
      maxT,
      innerW,
      innerH,
      flowMarkers,
      yTicks,
      yOf,
      isFlat: maxAbs === 0,
    };
  }, [points, capitalFlows, height]);

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!geometry) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const svgX = ((event.clientX - rect.left) / rect.width) * CHART_WIDTH;
    if (svgX < PAD.left || svgX > CHART_WIDTH - PAD.right) {
      setHoveredIdx(null);
      return;
    }
    let found = 0;
    for (let i = 0; i < geometry.coords.length; i++) {
      if (geometry.coords[i]!.x <= svgX) found = i;
      else break;
    }
    setHoveredIdx(found);
  };

  const activePoint =
    hoveredIdx !== null && geometry ? geometry.coords[hoveredIdx]!.point : null;
  const activeCoord =
    hoveredIdx !== null && geometry ? geometry.coords[hoveredIdx]! : null;
  const displayReturn = activePoint ? activePoint.netReturnPercent : netReturnPercent;
  const displayPnl = activePoint ? activePoint.realizedNetProfitMicros : realizedNetProfitMicros;
  const hasDeposits = capitalFlows.some((f) => f.kind === 'deposit');
  const hasWithdrawals = capitalFlows.some((f) => f.kind === 'withdrawal');

  return (
    <div className="arcana-returns-graph">
      <dl className="arcana-returns-stats">
        <div className="arcana-returns-stat">
          <dt>Net return</dt>
          <dd data-tone={returnTone(displayReturn)}>{formatSignedPercent(displayReturn)}</dd>
        </div>
        <div className="arcana-returns-stat">
          <dt>Realized PnL</dt>
          <dd data-tone={returnTone(displayPnl)}>{formatSignedUsd(displayPnl)}</dd>
        </div>
        <div className="arcana-returns-stat">
          <dt>Max drawdown</dt>
          <dd data-tone={maxDrawdownPercent > 0 ? 'negative' : 'neutral'}>
            {formatMaxDrawdown(maxDrawdownPercent)}
          </dd>
        </div>
        {activePoint && (
          <div className="arcana-returns-stat arcana-returns-stat--time">
            <dt>At</dt>
            <dd>{formatHoverTime(activePoint.at)}</dd>
          </div>
        )}
      </dl>

      {geometry ? (
        <svg
          className="arcana-returns-svg"
          viewBox={`0 0 ${CHART_WIDTH} ${height}`}
          role="img"
          aria-label={`${label}: net return ${formatSignedPercent(netReturnPercent)}, realized PnL ${formatSignedUsd(realizedNetProfitMicros)}, max drawdown ${formatMaxDrawdown(maxDrawdownPercent)}`}
          onPointerMove={onPointerMove}
          onPointerLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <clipPath id={`clip-pos-${uid}`}>
              <rect
                x={PAD.left}
                y={0}
                width={geometry.innerW + 2}
                height={Math.max(0, geometry.zeroY)}
              />
            </clipPath>
            <clipPath id={`clip-neg-${uid}`}>
              <rect
                x={PAD.left}
                y={geometry.zeroY}
                width={geometry.innerW + 2}
                height={Math.max(0, height - geometry.zeroY)}
              />
            </clipPath>
            <linearGradient id={`fill-pos-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--arcana-green)" stopOpacity="0.26" />
              <stop offset="100%" stopColor="var(--arcana-green)" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id={`fill-neg-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--arcana-red)" stopOpacity="0.02" />
              <stop offset="100%" stopColor="var(--arcana-red)" stopOpacity="0.26" />
            </linearGradient>
          </defs>

          {/* Zero baseline */}
          <line
            className="arcana-returns-svg__zero"
            x1={PAD.left}
            x2={CHART_WIDTH - PAD.right}
            y1={geometry.zeroY}
            y2={geometry.zeroY}
          />

          {/* Y axis labels */}
          {geometry.yTicks.map((tick) => (
            <text
              key={tick}
              className="arcana-returns-svg__tick"
              x={PAD.left - 8}
              y={geometry.yOf(tick) + 3.5}
              textAnchor="end"
            >
              {`${tick.toFixed(1)}%`}
            </text>
          ))}

          {/* X axis bounds */}
          <text
            className="arcana-returns-svg__tick"
            x={PAD.left}
            y={height - 4}
            textAnchor="start"
          >
            {formatShortDate(points[0]!.at)}
          </text>
          <text
            className="arcana-returns-svg__tick"
            x={CHART_WIDTH - PAD.right}
            y={height - 4}
            textAnchor="end"
          >
            {formatShortDate(points[points.length - 1]!.at)}
          </text>

          {/* Positive & negative stepped fills and strokes */}
          {!geometry.isFlat ? (
            <>
              <path
                d={geometry.area}
                fill={`url(#fill-pos-${uid})`}
                clipPath={`url(#clip-pos-${uid})`}
              />
              <path
                d={geometry.area}
                fill={`url(#fill-neg-${uid})`}
                clipPath={`url(#clip-neg-${uid})`}
              />
              <path
                d={geometry.line}
                fill="none"
                stroke="var(--arcana-green)"
                strokeWidth="1.75"
                clipPath={`url(#clip-pos-${uid})`}
              />
              <path
                d={geometry.line}
                fill="none"
                stroke="var(--arcana-red)"
                strokeWidth="1.75"
                clipPath={`url(#clip-neg-${uid})`}
              />
            </>
          ) : (
            <path
              d={geometry.line}
              fill="none"
              stroke="var(--arcana-text-subtle)"
              strokeWidth="1.5"
            />
          )}

          {/* Capital-flow markers (deposit / withdrawal timestamps; no dollar amounts) */}
          {geometry.flowMarkers.map((flow, idx) => (
            <line
              key={`${flow.kind}-${flow.at}-${idx}`}
              className={`arcana-returns-svg__flow arcana-returns-svg__flow--${flow.kind}`}
              x1={flow.x}
              x2={flow.x}
              y1={PAD.top}
              y2={height - PAD.bottom}
            />
          ))}

          {/* Hover reticle */}
          {activeCoord && (
            <g className="arcana-returns-svg__cursor" aria-hidden="true">
              <line
                x1={activeCoord.x}
                x2={activeCoord.x}
                y1={PAD.top}
                y2={height - PAD.bottom}
              />
              <circle cx={activeCoord.x} cy={activeCoord.y} r="3.5" />
            </g>
          )}
        </svg>
      ) : (
        <p className="arcana-returns-flat">No realized trades recorded yet.</p>
      )}

      {capitalFlows.length > 0 && (
        <p className="arcana-returns-flows">
          {hasDeposits && (
            <span>
              <i className="arcana-returns-flow-swatch arcana-returns-flow-swatch--deposit" aria-hidden="true" />
              Capital added (TWR invariant)
            </span>
          )}
          {hasWithdrawals && (
            <span>
              <i className="arcana-returns-flow-swatch arcana-returns-flow-swatch--withdrawal" aria-hidden="true" />
              Capital withdrawn (TWR invariant)
            </span>
          )}
        </p>
      )}
    </div>
  );
}

/**
 * The nightly net return card hosted on /house-of-arcana, placed directly under the introduction.
 * Shows the live Kalshi account's time-weighted net return curve and every grouped prod-live
 * hypothesis's curve with all names, claims, and strategy internals stripped at export time.
 */
export function ArcanaReturnsCard({ snapshot = SNAPSHOT }: { snapshot?: NightlyReturnsSnapshot }) {
  const updated = snapshot.generatedAt.slice(0, 10);

  return (
    <section
      className="arcana-returns-card arcana-paper"
      aria-labelledby="arcana-returns-heading"
      {...arcanaPaper}
    >
      <header className="arcana-returns-card__head">
        <div>
          <p className="arcana-kicker">Nightly Ledger · Kalshi Prod</p>
          <h2 id="arcana-returns-heading" className="arcana-returns-card__title">
            Account Net Return
          </h2>
        </div>
        <p className="arcana-returns-card__stamp">
          Updated <time dateTime={snapshot.generatedAt}>{updated}</time>
        </p>
      </header>

      <div className="arcana-returns-card__account">
        {snapshot.account.status === 'available' ? (
          <SteppedNetReturnGraph
            points={snapshot.account.points}
            capitalFlows={snapshot.account.capitalFlows}
            netReturnPercent={snapshot.account.netReturnPercent}
            realizedNetProfitMicros={snapshot.account.realizedNetProfitMicros}
            maxDrawdownPercent={snapshot.account.maxDrawdownPercent}
            height={CHART_HEIGHT_ACCOUNT}
            label="Kalshi production account time-weighted net return"
          />
        ) : (
          <div className="arcana-returns-empty" role="status">
            <p className="arcana-returns-empty__lead">Awaiting first funded live session</p>
            <p className="arcana-returns-empty__detail">
              Time-weighted net return, realized PnL, and maximum drawdown populate nightly once live
              production trading begins. Capital inflows are marked without distorting return.
            </p>
          </div>
        )}
      </div>

      {snapshot.groups.length > 0 && (
        <div className="arcana-returns-groups" aria-label="Live hypothesis groups">
          <div className="arcana-returns-groups__head">
            <span className="arcana-kicker">Live Hypothesis Groups</span>
            <span className="arcana-returns-groups__note">
              Names, claims, and strategy internals redacted
            </span>
          </div>
          {snapshot.groups.map((group) => (
            <section
              key={group.index}
              className="arcana-returns-group"
              aria-label={`Hypothesis group ${group.index}`}
            >
              <h3 className="arcana-returns-group__label">
                Group {String(group.index).padStart(2, '0')}
              </h3>
              <div className="arcana-returns-group__grid">
                {group.hypotheses.map((hypothesis) => (
                  <article key={hypothesis.index} className="arcana-returns-hypothesis">
                    <header className="arcana-returns-hypothesis__head">
                      <span className="arcana-returns-hypothesis__id">
                        {String(hypothesis.index).padStart(2, '0')}
                      </span>
                      <span
                        className="arcana-returns-hypothesis__status"
                        data-live={String(hypothesis.live)}
                      >
                        {hypothesis.live ? 'Live' : 'Closed'}
                      </span>
                    </header>
                    <SteppedNetReturnGraph
                      points={hypothesis.points}
                      netReturnPercent={hypothesis.netReturnPercent}
                      realizedNetProfitMicros={hypothesis.realizedNetProfitMicros}
                      maxDrawdownPercent={hypothesis.maxDrawdownPercent}
                      height={CHART_HEIGHT_HYPOTHESIS}
                      label={`Group ${group.index}, Hypothesis ${hypothesis.index} net return`}
                    />
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
