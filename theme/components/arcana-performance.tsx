import type { ReactNode } from 'react';
import rawPerformance from '../data/arcana-performance.json';
import {
  formatCompactNumber,
  formatDurationMs,
  formatGigabytes,
  type NightlyPerformanceSnapshot,
} from '../data/arcana-performance';
import { ArcanaLatencyChart } from './arcana-latency-chart';
import { arcanaNumeral } from './arcana-ordinal';
import { arcanaPaper } from './arcana-paper';
import { arcanaSigil } from './arcana-sigil';
import './arcana-performance.css';

const snapshot = rawPerformance as NightlyPerformanceSnapshot;

function PerfSigil({ id }: { id: string }) {
  const sigil = arcanaSigil(id);
  return (
    <svg className="arcana-perf__sigil" viewBox={sigil.viewBox} aria-hidden="true" focusable="false">
      {sigil.seeds.map((seed, n) => (
        <circle key={n} className={seed.lit ? 'is-lit' : undefined} cx={seed.x} cy={seed.y} r={seed.r} />
      ))}
    </svg>
  );
}

function PerfCard({
  index,
  id,
  kicker,
  title,
  subtitle,
  provenance,
  children,
}: {
  index: number;
  id: string;
  kicker: string;
  title: string;
  subtitle?: string;
  provenance?: string;
  children: ReactNode;
}) {
  return (
    <section className="arcana-perf__card arcana-paper" aria-labelledby={`arcana-perf-${id}`} {...arcanaPaper}>
      <span className="arcana-perf__numeral" aria-hidden="true">{arcanaNumeral(index)}</span>
      <header className="arcana-perf__head">
        <p className="arcana-perf__meta">
          <PerfSigil id={`perf-${id}`} />
          <span className="arcana-kicker">{arcanaNumeral(index)} · {kicker}</span>
        </p>
        <h3 id={`arcana-perf-${id}`} className="arcana-perf__title">{title}</h3>
        {subtitle && <p className="arcana-perf__subtitle">{subtitle}</p>}
      </header>
      <div className="arcana-perf__body">{children}</div>
      {provenance && <footer className="arcana-perf__foot">{provenance}</footer>}
    </section>
  );
}

function formatDate(iso: string): string {
  return iso.slice(0, 10);
}

function formatPhaseSeconds(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)} s`;
  return `${(seconds / 60).toFixed(1)} min`;
}

export function ArcanaPerformance({ notes }: { notes?: ReactNode }) {
  const { hardware, codebase, engine, ingestion, evals } = snapshot;
  const testRatio = codebase.productionLines > 0
    ? (codebase.testLines / codebase.productionLines).toFixed(2)
    : '0';

  return (
    <div className="arcana-perf">
      <PerfCard
        index={0}
        id="hardware"
        kicker="Local Iron & Scale"
        title="Hardware & Codebase"
        subtitle="Two Macs, zero cloud compute. Everything runs locally and syncs nightly."
        provenance={`Codebase measured on ${codebase.machine} · commit ${codebase.commit} · ${formatDate(codebase.recordedAt)}`}
      >
        <div className="arcana-perf__machines">
          {hardware.map((m) => (
            <div key={m.id} className="arcana-perf__machine">
              <div className="arcana-perf__machine-head">
                <span className="arcana-perf__machine-name">{m.label}</span>
                <span className="arcana-kicker">{m.cpu}</span>
              </div>
              <p className="arcana-perf__machine-specs">
                {m.cores} cores · {m.memoryGb} GB unified memory
                {m.storage ? ` · ${m.storage}` : ''}
              </p>
              <p className="arcana-perf__machine-role">{m.role}</p>
            </div>
          ))}
        </div>

        <dl className="arcana-perf__stats arcana-perf__stats--ruled">
          <div className="arcana-perf__stat">
            <dt className="arcana-kicker">Lines of code</dt>
            <dd>{codebase.totalLines.toLocaleString('en-US')}</dd>
          </div>
          <div className="arcana-perf__stat">
            <dt className="arcana-kicker">Production</dt>
            <dd>{codebase.productionLines.toLocaleString('en-US')}</dd>
          </div>
          <div className="arcana-perf__stat">
            <dt className="arcana-kicker">Tests</dt>
            <dd>
              {codebase.testLines.toLocaleString('en-US')}
              <small>{testRatio}× prod</small>
            </dd>
          </div>
        </dl>
      </PerfCard>

      <PerfCard
        index={1}
        id="engine"
        kicker="Research & Replay"
        title="Forecast & Backtest"
        subtitle={`${engine.captureDurationHours.toFixed(2)} hours of captured order-book & trade flow · ${formatCompactNumber(engine.totalRows)} rows · ${formatCompactNumber(engine.orderBookDeltas)} deltas · ${formatCompactNumber(engine.trades)} trades.`}
        provenance={`${engine.machine} · commit ${engine.commit} · ${formatDate(engine.recordedAt)}`}
      >
        <dl className="arcana-perf__stats">
          <div className="arcana-perf__stat">
            <dt className="arcana-kicker">Pinned forecast</dt>
            <dd>
              {formatDurationMs(engine.forecastPinnedMs)}
              <small>first compute {formatDurationMs(engine.forecastFirstComputeMs)}</small>
            </dd>
          </div>
          <div className="arcana-perf__stat">
            <dt className="arcana-kicker">Full backtest</dt>
            <dd>
              {formatDurationMs(engine.backtestTotalMs)}
              <small>replay {formatDurationMs(engine.backtestReplayMs)} · book read {formatDurationMs(engine.backtestOrderBookReadMs)}</small>
            </dd>
          </div>
          <div className="arcana-perf__stat">
            <dt className="arcana-kicker">Pinned backtest</dt>
            <dd>
              {formatDurationMs(engine.backtestPinnedMs)}
              <small>re-run on pinned source</small>
            </dd>
          </div>
        </dl>
      </PerfCard>

      <PerfCard
        index={2}
        id="ingestion"
        kicker="Live Market Capture"
        title="Ingestion Latency"
        subtitle={`${ingestion.durationHours.toFixed(2)} hours continuous production capture · ${formatCompactNumber(ingestion.messagesCommitted)} messages committed (${formatGigabytes(ingestion.payloadBytes)}) · ${ingestion.sustainedMsgsPerSec.toLocaleString('en-US')} msg/s · ${ingestion.rejected} rejected.`}
        provenance={`${ingestion.machine} · commit ${ingestion.commit} · ${formatDate(ingestion.recordedAt)} · ${ingestion.storedWindows.toLocaleString('en-US')} windows plotted by worst-window envelope`}
      >
        <ArcanaLatencyChart stages={ingestion.stages} durationHours={ingestion.durationHours} />
      </PerfCard>

      <PerfCard
        index={3}
        id="evals"
        kicker="Agent Benchmarks"
        title="Skill Eval Harness"
        subtitle={`Blind agent evaluation harness (Round ${evals.round}): isolated blind clones, seeded database snapshots, and automated hidden out-of-sample grading.`}
        provenance={`Committed Round ${evals.round} · ${formatDate(evals.recordedAt)}`}
      >
        <div className="arcana-perf__evals">
          {evals.tracks.map((track) => {
            const maxSec = Math.max(1, ...track.phases.map((p) => p.seconds));
            return (
              <div key={track.key} className="arcana-perf__eval">
                <div className="arcana-perf__eval-head">
                  <span className="arcana-perf__eval-name">{track.label}</span>
                  <span className="arcana-perf__eval-total">
                    {track.avgSessionMinutes.toFixed(1)} min
                    <small>avg of {track.runs} blind runs</small>
                  </span>
                </div>
                <dl className="arcana-perf__phases">
                  {track.phases.map((p) => (
                    <div key={p.key} className="arcana-perf__phase">
                      <dt>{p.label}</dt>
                      <dd>
                        <span className="arcana-perf__phase-bar" aria-hidden="true">
                          <span style={{ width: `${Math.max(2, (p.seconds / maxSec) * 100)}%` }} />
                        </span>
                        <span className="arcana-perf__phase-val">{formatPhaseSeconds(p.seconds)}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
      </PerfCard>

      {notes && <div className="arcana-perf__notes arcana-prose">{notes}</div>}
    </div>
  );
}
