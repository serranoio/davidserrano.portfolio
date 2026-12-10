/**
 * Public, zero-internals nightly performance snapshot exported from The House of Arcana
 * (`bun run performance:nightly`). Single source of truth for Hardware (shared by
 * Software Factory › Tech Stack and Performance) and all Performance tab telemetry.
 *
 * Exclusions enforced at both export and sync boundaries:
 * - No market counts, no ClickHouse storage/compression numbers, no flamegraphs or .cpuprofile,
 *   no local filesystem paths, and no internal strategy/market identifiers.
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

export interface CodebaseMetrics extends PerformanceProvenance {
  productionLines: number;
  testLines: number;
  totalLines: number;
}

export interface EngineBenchmarkMetrics extends PerformanceProvenance {
  captureDurationHours: number;
  totalRows: number;
  orderBookDeltas: number;
  trades: number;
  forecastPinnedMs: number;
  forecastFirstComputeMs: number;
  forecastResolveAndPinMs: number;
  backtestTotalMs: number;
  backtestReplayMs: number;
  backtestPinnedMs: number;
  backtestOrderBookReadMs: number;
}

export type LatencyStageKey =
  | 'admission'
  | 'headCommitLatency'
  | 'insertLatency'
  | 'delivery'
  | 'exchangeAgeAtConsumer';

export interface LatencyPercentiles {
  p50: number;
  p95: number;
  p99: number;
  p999: number;
  max: number;
}

export interface LatencyWindowPoint {
  /** Elapsed seconds from capture start. */
  t: number;
  p50: number | null;
  p99: number | null;
  max: number | null;
}

export interface LatencyStageSeries {
  key: LatencyStageKey;
  label: string;
  unit: 'ms';
  totals: LatencyPercentiles;
  points: readonly LatencyWindowPoint[];
}

export interface IngestionLatencyMetrics extends PerformanceProvenance {
  durationHours: number;
  messagesCommitted: number;
  rejected: number;
  payloadBytes: number;
  sustainedMsgsPerSec: number;
  storedWindows: number;
  windowsPerPoint: number;
  stages: readonly LatencyStageSeries[];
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
  schemaVersion: 1;
  generatedAt: string;
  hardware: readonly PerformanceMachine[];
  codebase: CodebaseMetrics;
  engine: EngineBenchmarkMetrics;
  ingestion: IngestionLatencyMetrics;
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

export function formatElapsedHours(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hours === 0) return `${mins}m`;
  return `${hours}h ${String(mins).padStart(2, '0')}m`;
}
