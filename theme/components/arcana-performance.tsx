import type { ReactNode } from 'react';
import rawPerformance from '../data/arcana-performance.json';
import {
  formatCompactNumber,
  formatDurationMs,
  formatGigabytes,
  formatLatencyMs,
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
  const { hardware, engine, pipeline, evals } = snapshot;
  const ctx = pipeline.captureContext;
  const pipelineSubtitle = ctx
    ? `${formatCompactNumber(ctx.messagesCommitted)} production messages committed (${formatGigabytes(ctx.payloadBytes)}) at ${ctx.sustainedMsgsPerSec.toLocaleString('en-US')} msg/s · ${ctx.rejected} rejected · ${formatLatencyMs(ctx.durableWriteP50Ms)} median durable write. Forward pipeline measured across ${pipeline.watermarks.toLocaleString('en-US')} watermarks (${pipeline.durationMinutes.toFixed(0)} min, ${pipeline.steadyStateDbReads} steady-state DB reads).`
    : `End-to-end forward pipeline measured across ${pipeline.watermarks.toLocaleString('en-US')} watermarks (${pipeline.durationMinutes.toFixed(0)} min, ${pipeline.steadyStateDbReads} steady-state DB reads).`;

  return (
    <div className="arcana-perf">
      <PerfCard
        index={0}
        id="hardware"
        kicker="Local Iron"
        title="Hardware"
        subtitle="Two Macs, zero cloud compute. Everything runs locally and syncs nightly."
        provenance={`Hardware synced · ${formatDate(snapshot.generatedAt)}`}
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
      </PerfCard>

      <PerfCard
        index={1}
        id="engine"
        kicker="Research & Replay"
        title="Forecast & Backtest"
        subtitle={`On ${engine.captureDurationHours.toFixed(2)} hours of market data (order-book & trade flow): ${formatCompactNumber(engine.orderBookDeltas)} order-book deltas and ${formatCompactNumber(engine.trades)} trades. Here is how fast they ran.`}
        provenance={`Replayed from pinned hot cache after one-time ClickHouse load · ${engine.machine} · commit ${engine.commit} · ${formatDate(engine.recordedAt)}`}
      >
        <dl className="arcana-perf__stats">
          <div className="arcana-perf__stat">
            <dt className="arcana-kicker">Forecast (hot cache)</dt>
            <dd>
              {formatDurationMs(engine.forecastPinnedMs)}
              <small>pinned snapshot · 0 DB reads</small>
            </dd>
          </div>
          <div className="arcana-perf__stat">
            <dt className="arcana-kicker">Backtest (hot cache)</dt>
            <dd>
              {formatDurationMs(engine.backtestPinnedMs)}
              <small>decisions + book execution · pinned snapshot</small>
            </dd>
          </div>
        </dl>
      </PerfCard>

      <PerfCard
        index={2}
        id="pipeline"
        kicker="End-to-End Pipeline"
        title="Pipeline Latency"
        subtitle={pipelineSubtitle}
        provenance={`${pipeline.machine} · commit ${pipeline.commit} · ${formatDate(pipeline.recordedAt)} · ${pipeline.source === 'live-session' ? 'live production session' : 'forward pipeline benchmark'}`}
      >
        <ArcanaLatencyChart stages={pipeline.stages} durationMinutes={pipeline.durationMinutes} />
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
