import { useId, useMemo, useState, type MouseEvent } from 'react';
import {
  formatElapsedDuration,
  formatLatencyMs,
  type LatencyWindowPoint,
  type PipelineStageKey,
  type PipelineStageSeries,
} from '../data/arcana-performance';
import './arcana-latency-chart.css';

const CHART = { width: 760, height: 248, padTop: 16, padRight: 16, padBottom: 32, padLeft: 62 };
const PLOT_W = CHART.width - CHART.padLeft - CHART.padRight;
const PLOT_H = CHART.height - CHART.padTop - CHART.padBottom;

function _polyline(
  points: readonly LatencyWindowPoint[],
  field: 'p50' | 'p99' | 'max',
  xOf: (t: number) => number,
  yOf: (v: number) => number,
): string {
  const segments: string[] = [];
  let penDown = false;
  for (const pt of points) {
    const v = pt[field];
    if (v === null || !Number.isFinite(v)) {
      penDown = false;
      continue;
    }
    const cmd = penDown ? 'L' : 'M';
    segments.push(`${cmd}${xOf(pt.t).toFixed(1)} ${yOf(v).toFixed(1)}`);
    penDown = true;
  }
  return segments.join(' ');
}

function _niceMax(raw: number): number {
  if (raw <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / exp;
  const step = norm <= 1.2 ? 1.2 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  return step * exp;
}

/**
 * Interactive SVG time-series chart of Arcana's two end-to-end pipeline paths:
 * Ingestion -> Forecast and Ingestion -> Trade Decision & Execution.
 * Uses Arcana design tokens exclusively (--arcana-*); no external charting runtime.
 */
export function ArcanaLatencyChart({
  stages,
  durationMinutes,
}: {
  stages: readonly PipelineStageSeries[];
  durationMinutes: number;
}) {
  const titleId = useId();
  const [selectedKey, setSelectedKey] = useState<PipelineStageKey>(
    stages.find((s) => s.key === 'ingestionToExecution')?.key ?? stages[0]!.key,
  );
  const [showMax, setShowMax] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const stage = stages.find((s) => s.key === selectedKey) ?? stages[0]!;
  const points = stage.points;

  const { maxT, yMax, yTicks, xTicks, p50Path, p99Path, maxPath, xOf, yOf } = useMemo(() => {
    const lastT = Math.max(1, points[points.length - 1]?.t ?? durationMinutes * 60);
    let peak = 0;
    for (const pt of points) {
      if (pt.p50 !== null) peak = Math.max(peak, pt.p50);
      if (pt.p99 !== null) peak = Math.max(peak, pt.p99);
      if (showMax && pt.max !== null) peak = Math.max(peak, pt.max);
    }
    const ceiling = _niceMax(peak * 1.08);
    const xFn = (t: number) => CHART.padLeft + (t / lastT) * PLOT_W;
    const yFn = (v: number) => CHART.padTop + PLOT_H - (Math.min(v, ceiling) / ceiling) * PLOT_H;
    return {
      maxT: lastT,
      yMax: ceiling,
      yTicks: [0, 0.25, 0.5, 0.75, 1].map((frac) => ceiling * frac),
      xTicks: [0, 0.25, 0.5, 0.75, 1].map((frac) => Math.round(lastT * frac)),
      p50Path: _polyline(points, 'p50', xFn, yFn),
      p99Path: _polyline(points, 'p99', xFn, yFn),
      maxPath: showMax ? _polyline(points, 'max', xFn, yFn) : '',
      xOf: xFn,
      yOf: yFn,
    };
  }, [points, showMax, durationMinutes]);

  const hovered = hoverIdx !== null ? points[hoverIdx] : null;

  const onMove = (event: MouseEvent<SVGSVGElement>) => {
    if (!points.length) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = ((event.clientX - rect.left) / rect.width) * CHART.width;
    const frac = Math.max(0, Math.min(1, (relX - CHART.padLeft) / PLOT_W));
    const targetT = frac * maxT;
    let nearest = 0;
    let best = Infinity;
    for (let i = 0; i < points.length; i += 1) {
      const dist = Math.abs(points[i]!.t - targetT);
      if (dist < best) {
        best = dist;
        nearest = i;
      }
    }
    setHoverIdx(nearest);
  };

  const percentileRows: readonly [string, number][] = [
    ['p50', stage.totals.p50],
    ['p95', stage.totals.p95],
    ['p99', stage.totals.p99],
    ...(stage.totals.p999 !== undefined ? ([['p99.9', stage.totals.p999]] as const) : []),
    ['Max', stage.totals.max],
  ];

  return (
    <div className="arcana-latency">
      <div className="arcana-latency__stages" role="tablist" aria-label="End-to-end pipeline latency paths">
        {stages.map((s) => (
          <button
            key={s.key}
            type="button"
            role="tab"
            aria-selected={s.key === stage.key}
            className="arcana-latency__stage"
            onClick={() => {
              setSelectedKey(s.key);
              setHoverIdx(null);
            }}
          >
            <span className="arcana-latency__stage-label">{s.label}</span>
            <span className="arcana-latency__stage-p50">{formatLatencyMs(s.totals.p50)}</span>
          </button>
        ))}
      </div>

      <p className="arcana-latency__desc">
        {stage.description}
        {stage.orderAckMs && (
          <span className="arcana-latency__ack">
            {' '}· + Kalshi order ack p50 {formatLatencyMs(stage.orderAckMs.p50)} / p99 {formatLatencyMs(stage.orderAckMs.p99)}
          </span>
        )}
      </p>

      <dl className="arcana-latency__percentiles" aria-label={`${stage.label} run totals`}>
        {percentileRows.map(([label, value]) => (
          <div key={label} className="arcana-latency__pct">
            <dt className="arcana-kicker">{label}</dt>
            <dd>{formatLatencyMs(value)}</dd>
          </div>
        ))}
      </dl>

      {points.length > 0 && (
        <>
          <div className="arcana-latency__bar">
            <div className="arcana-latency__legend" aria-hidden="true">
              <span className="arcana-latency__key arcana-latency__key--p50">p50</span>
              <span className="arcana-latency__key arcana-latency__key--p99">p99</span>
              {showMax && <span className="arcana-latency__key arcana-latency__key--max">max</span>}
            </div>
            <div className="arcana-latency__readout" aria-live="polite">
              {hovered ? (
                <>
                  <span>{formatElapsedDuration(hovered.t)}</span>
                  <span>p50 {hovered.p50 !== null ? formatLatencyMs(hovered.p50) : '—'}</span>
                  <span>p99 {hovered.p99 !== null ? formatLatencyMs(hovered.p99) : '—'}</span>
                  <span>max {hovered.max !== null ? formatLatencyMs(hovered.max) : '—'}</span>
                </>
              ) : (
                <span>Hover chart to inspect window buckets ({points.length} points)</span>
              )}
            </div>
            <button
              type="button"
              className="arcana-latency__toggle"
              aria-pressed={showMax}
              onClick={() => setShowMax((prev) => !prev)}
            >
              {showMax ? 'Hide max spikes' : 'Show max spikes'}
            </button>
          </div>

          <svg
            className="arcana-latency__svg"
            viewBox={`0 0 ${CHART.width} ${CHART.height}`}
            role="img"
            aria-labelledby={titleId}
            onMouseMove={onMove}
            onMouseLeave={() => setHoverIdx(null)}
          >
            <title id={titleId}>
              {stage.label} latency over {durationMinutes.toFixed(0)} minutes: median {formatLatencyMs(stage.totals.p50)},
              p99 {formatLatencyMs(stage.totals.p99)}, scale up to {formatLatencyMs(yMax)}.
            </title>

            {yTicks.map((val, i) => {
              const y = yOf(val);
              return (
                <g key={i} className="arcana-latency__grid">
                  <line x1={CHART.padLeft} x2={CHART.width - CHART.padRight} y1={y} y2={y} />
                  <text x={CHART.padLeft - 8} y={y + 3.5} textAnchor="end">{formatLatencyMs(val)}</text>
                </g>
              );
            })}

            {xTicks.map((t, i) => {
              const x = xOf(t);
              return (
                <text key={i} className="arcana-latency__axis" x={x} y={CHART.height - 8} textAnchor="middle">
                  {formatElapsedDuration(t)}
                </text>
              );
            })}

            {showMax && maxPath && <path className="arcana-latency__line arcana-latency__line--max" d={maxPath} />}
            {p99Path && <path className="arcana-latency__line arcana-latency__line--p99" d={p99Path} />}
            {p50Path && <path className="arcana-latency__line arcana-latency__line--p50" d={p50Path} />}

            {hovered && (
              <g className="arcana-latency__cursor" aria-hidden="true">
                <line x1={xOf(hovered.t)} x2={xOf(hovered.t)} y1={CHART.padTop} y2={CHART.padTop + PLOT_H} />
                {hovered.p50 !== null && (
                  <circle className="arcana-latency__dot--p50" cx={xOf(hovered.t)} cy={yOf(hovered.p50)} r={3.5} />
                )}
                {hovered.p99 !== null && (
                  <circle className="arcana-latency__dot--p99" cx={xOf(hovered.t)} cy={yOf(hovered.p99)} r={3.5} />
                )}
                {showMax && hovered.max !== null && (
                  <circle className="arcana-latency__dot--max" cx={xOf(hovered.t)} cy={yOf(hovered.max)} r={3} />
                )}
              </g>
            )}
          </svg>
        </>
      )}
    </div>
  );
}
