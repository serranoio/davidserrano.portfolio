/**
 * Public, zero-internals nightly performance snapshot exported from The Station of Arcana
 * (`bun run performance:nightly`). Single source of truth for Hardware (shared by
 * Software Factory › Tech Stack and Performance) and all Performance tab telemetry.
 *
 * Exclusions enforced at both export and sync boundaries:
 * - No LOC/test counts, no market counts, no ClickHouse storage/compression numbers,
 *   no flamegraphs or .cpuprofile, no local filesystem paths, and no internal
 *   strategy/market identifiers.
 */

export interface PerformanceMachine {
  id: 'mac-studio' | 'macbook-pro';
  label: string;
  role: string;
  cpu: string;
  cores: number;
  memoryGb: number;
  storage?: string;
}

export interface PerformanceProvenance {
  recordedAt: string;
  commit: string;
  machine: string;
}

export interface EngineBenchmarkMetrics extends PerformanceProvenance {
  captureDurationHours: number;
  orderBookDeltas: number;
  trades: number;
  forecastPinnedMs: number;
  backtestPinnedMs: number;
}

export type PipelineStageKey = 'ingestionToForecast' | 'ingestionToExecution';

export interface LatencyPercentiles {
  p50: number;
  p95: number;
  p99: number;
  max: number;
  p999?: number;
}

export interface LatencyWindowPoint {
  /** Elapsed seconds from run start. */
  t: number;
  p50: number | null;
  p99: number | null;
  max: number | null;
}

export interface PipelineStageSeries {
  key: PipelineStageKey;
  label: string;
  description: string;
  unit: 'ms';
  totals: LatencyPercentiles;
  /** Optional live-only external venue RTT (order submit -> Kalshi REST ack). */
  orderAckMs?: LatencyPercentiles;
  points: readonly LatencyWindowPoint[];
}

export interface ProductionCaptureContext {
  durationHours: number;
  messagesCommitted: number;
  rejected: number;
  payloadBytes: number;
  sustainedMsgsPerSec: number;
  durableWriteP50Ms: number;
  durableWriteP99Ms: number;
}

export interface PipelineLatencyMetrics extends PerformanceProvenance {
  source: 'live-session' | 'forward-benchmark';
  durationMinutes: number;
  watermarks: number;
  steadyStateDbReads: number;
  captureContext?: ProductionCaptureContext;
  stages: readonly PipelineStageSeries[];
}

export interface EvalPhaseTiming {
  key: string;
  label: string;
  seconds: number;
}

export interface EvalTrackTiming {
  key: 'discovery' | 'optimization';
  label: 'Discovery' | 'Optimization';
  runs: number;
  avgSessionMinutes: number;
  phases: readonly EvalPhaseTiming[];
}

export interface EvalHarnessMetrics {
  round: number;
  recordedAt: string;
  tracks: readonly EvalTrackTiming[];
}

export interface NightlyPerformanceSnapshot {
  schemaVersion: 2;
  generatedAt: string;
  hardware: readonly PerformanceMachine[];
  engine: EngineBenchmarkMetrics;
  pipeline: PipelineLatencyMetrics;
  evals: EvalHarnessMetrics;
}

export function formatHardwareLine(machine: PerformanceMachine): string {
  const parts = [`${machine.cpu}`, `${machine.cores} cores`, `${machine.memoryGb} GB`];
  if (machine.storage) parts.push(machine.storage);
  return `${machine.label}: ${parts.join(' · ')} (${machine.role})`;
}

export function formatDurationMs(ms: number): string {
  if (ms < 1) return `${(ms * 1000).toFixed(0)} µs`;
  if (ms < 10) return `${ms.toFixed(2)} ms`;
  if (ms < 100) return `${ms.toFixed(1)} ms`;
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const seconds = ms / 1000;
  return `${seconds < 10 ? seconds.toFixed(2) : seconds.toFixed(1)} s`;
}

export function formatLatencyMs(ms: number): string {
  if (ms < 0.01) return `${(ms * 1000).toFixed(0)} µs`;
  if (ms < 1) return `${ms.toFixed(3)} ms`;
  if (ms < 10) return `${ms.toFixed(2)} ms`;
  if (ms < 1000) return `${ms.toFixed(1)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function formatCompactNumber(value: number): string {
  if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toLocaleString('en-US');
}

export function formatGigabytes(bytes: number): string {
  return `${(bytes / 1e9).toFixed(2)} GB`;
}

export function formatElapsedDuration(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  const hours = Math.floor(whole / 3600);
  const mins = Math.floor((whole % 3600) / 60);
  const secs = whole % 60;
  if (hours > 0) return `${hours}h ${String(mins).padStart(2, '0')}m`;
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins}m`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}
