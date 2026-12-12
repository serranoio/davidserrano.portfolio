import { useId, useMemo, useState, type PointerEvent } from 'react';
import canary from '../data/arcana-canary.json';
import silverRows from '../data/silver-backtest.json';
import rawSnapshot from '../data/arcana-returns.json';
import {
  formatDeploymentLabel,
  formatMaxDrawdown,
  formatSignedPercent,
  formatSignedUsd,
  returnTone,
  type NightlyCapitalFlow,
  type NightlyDeploymentSpan,
  type NightlyReturnPoint,
  type NightlyReturnsSnapshot,
  type NightlySummaryTable,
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
  deployments?: readonly NightlyDeploymentSpan[];
  summary?: NightlySummaryTable | null;
  netReturnPercent: number;
  realizedNetProfitMicros: number;
  maxDrawdownPercent: number;
  height: number;
  label: string;
}

function formatNumber(value: number, digits: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function formatUsd(usd: number): string {
  return `$${formatNumber(usd, 2)}`;
}

function NightlySummaryRows({ summary }: { summary: NightlySummaryTable }) {
  const attempts = summary.attempts ?? (summary.traded + summary.unfilled);
  const fillRate = summary.fillRatePercent ?? (attempts ? (summary.traded / attempts) * 100 : null);
  // Older snapshots combine closed non-wins.
  const other = summary.traded - summary.won - summary.openTrades;
  const countWithRate = (count: number, rate: number | null) =>
    rate === null ? formatNumber(count, 0) : `${formatNumber(count, 0)} (${Number(rate.toFixed(2))}%)`;
  return (
    <div className="arcana-returns-summary" data-arcana-summary>
      <table className="arcana-returns-summary__table" aria-label="Trading summary">
        <tbody>
          <tr>
            <th scope="row">Markets appeared</th>
            <td>{formatNumber(summary.marketsAppeared, 0)}</td>
          </tr>
          <tr>
            <th scope="row">Trade attempts</th>
            <td>{formatNumber(attempts, 0)}</td>
          </tr>
          {summary.pending !== undefined && (
            <tr className="arcana-returns-summary__subrow">
              <th scope="row">Pending</th>
              <td>{formatNumber(summary.pending, 0)}</td>
            </tr>
          )}
          <tr className="arcana-returns-summary__subrow">
            <th scope="row">Unfilled</th>
            <td>{formatNumber(summary.unfilled, 0)}</td>
          </tr>
          <tr className="arcana-returns-summary__subrow">
            <th scope="row">Filled</th>
            <td>{countWithRate(summary.traded, fillRate)}</td>
          </tr>
          <tr className="arcana-returns-summary__outcome">
            <th scope="row">Won</th>
            <td>{countWithRate(summary.won, summary.winRatePercent)}</td>
          </tr>
          <tr className="arcana-returns-summary__outcome">
            <th scope="row">{summary.lost !== undefined || other === 0 ? 'Lost' : 'Other outcomes'}</th>
            <td>{formatNumber(summary.lost ?? other, 0)}</td>
          </tr>
          {summary.even !== undefined && (
            <tr className="arcana-returns-summary__outcome">
              <th scope="row">Break-even</th>
              <td>{formatNumber(summary.even, 0)}</td>
            </tr>
          )}
          {summary.unknown !== undefined && (
            <tr className="arcana-returns-summary__outcome">
              <th scope="row">Unknown</th>
              <td>{formatNumber(summary.unknown, 0)}</td>
            </tr>
          )}
          {(summary.attempts !== undefined || summary.openTrades > 0) && (
            <tr className="arcana-returns-summary__outcome">
              <th scope="row">Open</th>
              <td>{formatNumber(summary.openTrades, 0)}</td>
            </tr>
          )}
          <tr>
            <th scope="row">Filled contracts</th>
            <td>{formatNumber(summary.filledContractsInHundredths / 100, 2)}</td>
          </tr>
          <tr>
            <th scope="row">Avg stake used</th>
            <td>{summary.averageStakeUsedUsd === null ? '—' : formatUsd(summary.averageStakeUsedUsd)}</td>
          </tr>
          <tr>
            <th scope="row">Average fill price</th>
            <td>
              {summary.averageFillPriceUsd === null ? '—' : `$${summary.averageFillPriceUsd.toFixed(4)}`}
            </td>
          </tr>
          <tr>
            <th scope="row">Starting capital</th>
            <td>{formatUsd(summary.startingCapitalMicros / 1_000_000)}</td>
          </tr>
          <tr className="arcana-returns-summary__emphasis">
            <th scope="row">Net profit after fees</th>
            <td
              data-tone={
                summary.realizedNetProfitMicros === null
                  ? 'neutral'
                  : returnTone(summary.realizedNetProfitMicros)
              }
            >
              {summary.realizedNetProfitMicros === null
                ? '—'
                : formatSignedUsd(summary.realizedNetProfitMicros)}
            </td>
          </tr>
          <tr className="arcana-returns-summary__emphasis">
            <th scope="row">Net return</th>
            <td
              data-tone={
                summary.netReturnPercent === null ? 'neutral' : returnTone(summary.netReturnPercent)
              }
            >
              {summary.netReturnPercent === null ? '—' : formatSignedPercent(summary.netReturnPercent)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function SteppedNetReturnGraph({
  points,
  capitalFlows = [],
  deployments = [],
  summary,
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

    const laneEnds: number[] = [];
    const deploymentBands = deployments
      .map((span) => {
        const startMs = Date.parse(span.startedAt);
        const stopMs = span.stoppedAt === null ? null : Date.parse(span.stoppedAt);
        return { span, startMs, stopMs };
      })
      .filter(
        ({ startMs, stopMs }) =>
          Number.isFinite(startMs) &&
          startMs <= maxT &&
          (stopMs === null || (Number.isFinite(stopMs) && stopMs >= minT)),
      )
      .sort(
        (a, b) =>
          a.startMs - b.startMs ||
          (a.stopMs ?? Number.POSITIVE_INFINITY) - (b.stopMs ?? Number.POSITIVE_INFINITY),
      )
      .map(({ span, startMs, stopMs }) => {
        const clippedStart = Math.max(minT, startMs);
        const clippedEnd = Math.min(maxT, Math.max(clippedStart, stopMs ?? maxT));
        let lane = laneEnds.findIndex((end) => end <= clippedStart);
        if (lane < 0) {
          lane = laneEnds.length;
          laneEnds.push(clippedEnd);
        } else {
          laneEnds[lane] = clippedEnd;
        }
        const x0 = xOf(clippedStart);
        const x1 = xOf(clippedEnd);
        return {
          span,
          label: formatDeploymentLabel(span),
          lane,
          tone: (span.index - 1) % 4,
          x0,
          x1,
          width: Math.max(3, x1 - x0),
          startMs,
          stopMs,
          startsInside: startMs >= minT && startMs <= maxT,
          stopsInside: stopMs !== null && stopMs >= minT && stopMs <= maxT,
        };
      });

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
      deploymentBands,
      yTicks,
      yOf,
      isFlat: maxAbs === 0,
    };
  }, [points, capitalFlows, deployments, height]);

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
  const activeDeployments =
    activeCoord && geometry
      ? geometry.deploymentBands.filter(
          (band) =>
            band.startMs <= activeCoord.t &&
            (band.stopMs === null || activeCoord.t <= band.stopMs),
        )
      : [];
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
            <dd>
              {formatHoverTime(activePoint.at)}
              {activeDeployments.length > 0 && (
                <span className="arcana-returns-stat__deployed">
                  {' · '}
                  {activeDeployments.map((d) => d.label).join(', ')}
                </span>
              )}
            </dd>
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

          {/* Deployment time ranges (redacted start/stop spans aligned to the curve) */}
          {geometry.deploymentBands.map((band, idx) => {
            const laneH = 12;
            const laneGap = 3;
            const y = PAD.top + 2 + band.lane * (laneH + laneGap);
            const midY = y + laneH / 2;
            return (
              <g
                key={`${band.span.index}-${band.span.startedAt}-${idx}`}
                className={`arcana-returns-svg__deployment arcana-returns-svg__deployment--${band.tone}`}
              >
                <rect x={band.x0} y={y} width={band.width} height={laneH} rx={2} />
                <line
                  className="arcana-returns-svg__deployment-top"
                  x1={band.x0}
                  x2={band.x0 + band.width}
                  y1={y}
                  y2={y}
                />
                {band.startsInside && (
                  <>
                    <line
                      className="arcana-returns-svg__deployment-start"
                      x1={band.x0}
                      x2={band.x0}
                      y1={y}
                      y2={height - PAD.bottom}
                    />
                    <circle
                      className="arcana-returns-svg__deployment-cap"
                      cx={band.x0}
                      cy={midY}
                      r={2.75}
                    />
                  </>
                )}
                {band.stopsInside && (
                  <>
                    <line
                      className="arcana-returns-svg__deployment-stop"
                      x1={band.x1}
                      x2={band.x1}
                      y1={y}
                      y2={height - PAD.bottom}
                    />
                    <rect
                      className="arcana-returns-svg__deployment-cap"
                      x={band.x1 - 2.75}
                      y={midY - 2.75}
                      width={5.5}
                      height={5.5}
                    />
                  </>
                )}
                {band.width >= 56 && (
                  <text
                    className="arcana-returns-svg__deployment-label"
                    x={band.x0 + 5}
                    y={midY + 3}
                  >
                    {band.label}
                  </text>
                )}
              </g>
            );
          })}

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

      {geometry && geometry.deploymentBands.length > 0 && (
        <ul className="arcana-returns-deployments" aria-label="Deployed hypotheses in period">
          {geometry.deploymentBands.map((band, idx) => (
            <li
              key={`${band.span.index}-${band.span.startedAt}-${idx}`}
              className="arcana-returns-deployments__item"
            >
              <i
                className={`arcana-returns-deployment-swatch arcana-returns-deployment-swatch--${band.tone}`}
                aria-hidden="true"
              />
              <strong>{band.label}</strong>
              {' · Deployed '}
              <time dateTime={band.span.startedAt}>{formatHoverTime(band.span.startedAt)}</time>
              {' · '}
              {band.span.stoppedAt ? (
                <>
                  {'Stopped '}
                  <time dateTime={band.span.stoppedAt}>{formatHoverTime(band.span.stoppedAt)}</time>
                </>
              ) : (
                <span className="arcana-returns-deployments__active">Active</span>
              )}
            </li>
          ))}
        </ul>
      )}

      {summary && <NightlySummaryRows summary={summary} />}
    </div>
  );
}

/**
 * The nightly net return card hosted on /station-of-arcana, placed directly under the introduction.
 * Shows the live Kalshi account's time-weighted net return curve and every grouped prod-live
 * hypothesis's curve with all names, claims, and strategy internals stripped at export time.
 */
export function ArcanaReturnsCard({ snapshot = SNAPSHOT }: { snapshot?: NightlyReturnsSnapshot }) {
  const canaryStart = Date.parse(canary.account.deployments[0].startedAt);
  const hasLaterDeployment = snapshot.account.status === 'available' &&
    snapshot.account.deployments.some(span => Date.parse(span.startedAt) > canaryStart);

  return (
    <>
      <AccountReport snapshot={canary as NightlyReturnsSnapshot} pinned />
      {hasLaterDeployment
        ? <AccountReport snapshot={snapshot} />
        : <span hidden data-arcana-latest={snapshot.generatedAt} />}
    </>
  );
}

function SilverBacktest() {
  return (
    <section className="arcana-returns-summary">
      <h3 className="arcana-kicker">Silver — Backtest</h3>
      <table className="arcana-returns-summary__table arcana-silver" aria-label="Silver backtest">
        <thead>
          <tr>
            <th scope="col">Metric</th>
            <th scope="col">Training</th>
            <th scope="col">Validation</th>
          </tr>
        </thead>
        <tbody>
          {silverRows.map(([label, training, validation]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{training}</td>
              <td>{validation}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function AccountReport({ snapshot, pinned = false }: {
  snapshot: NightlyReturnsSnapshot;
  pinned?: boolean;
}) {
  const heading = useId();
  const updated = snapshot.generatedAt.slice(0, 10);

  return (
    <section
      className="arcana-returns-card arcana-paper"
      aria-labelledby={heading}
      data-arcana-latest={pinned ? undefined : snapshot.generatedAt}
      {...arcanaPaper}
    >
      <header className="arcana-returns-card__head">
        <div>
          <p className="arcana-kicker">{pinned ? 'Kalshi Prod' : 'Nightly Ledger · Kalshi Prod · Cumulative account'}</p>
          <h2 id={heading} className="arcana-returns-card__title">
            {pinned ? 'Canary Deployment' : 'Latest Deployment'}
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
            deployments={snapshot.account.deployments}
            summary={snapshot.account.summary}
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
                      summary={hypothesis.summary}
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
      {pinned && <SilverBacktest />}
    </section>
  );
}
