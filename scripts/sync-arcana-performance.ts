/**
 * Syncs a redacted nightly performance snapshot from The Station of Arcana into this portfolio:
 *   1. Validates the zero-internals allowlist schema (schemaVersion: 2).
 *   2. Rejects any forbidden tokens (LOC/test counts, market counts, ClickHouse storage metrics,
 *      flamegraphs, .cpuprofile, local filesystem paths, or internal strategy/market identifiers).
 *   3. Overwrites theme/data/arcana-performance.json.
 *   4. Rebuilds the site unless `--skip-build` is passed.
 *
 *   bun run arcana:sync-performance [<snapshot.json>] [--skip-build]
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { NightlyPerformanceSnapshot } from '../theme/data/arcana-performance';

const ROOT = path.resolve(import.meta.dir, '..');
const DATA_PATH = path.join(ROOT, 'theme/data/arcana-performance.json');

const FORBIDDEN_TEXT =
  /gold|KXGOLD|lockedDrift|KXMOCK|cpuprofile|flamegraph|ZSTD|GB\/day|\/Users\/|\/Volumes\/|\b\d+\s+markets\b/i;

const ALLOWED_TOP_KEYS = new Set([
  'schemaVersion',
  'generatedAt',
  'hardware',
  'engine',
  'pipeline',
  'evals',
]);
const ALLOWED_MACHINE_KEYS = new Set(['id', 'label', 'role', 'cpu', 'cores', 'memoryGb', 'storage']);
const ALLOWED_ENGINE_KEYS = new Set([
  'recordedAt',
  'commit',
  'machine',
  'captureDurationHours',
  'orderBookDeltas',
  'trades',
  'forecastPinnedMs',
  'backtestPinnedMs',
]);
const ALLOWED_PIPELINE_KEYS = new Set([
  'recordedAt',
  'commit',
  'machine',
  'source',
  'durationMinutes',
  'watermarks',
  'steadyStateDbReads',
  'captureContext',
  'stages',
]);
const ALLOWED_CAPTURE_CONTEXT_KEYS = new Set([
  'durationHours',
  'messagesCommitted',
  'rejected',
  'payloadBytes',
  'sustainedMsgsPerSec',
  'durableWriteP50Ms',
  'durableWriteP99Ms',
]);
const ALLOWED_STAGE_KEYS = new Set(['key', 'label', 'description', 'unit', 'totals', 'orderAckMs', 'points']);
const ALLOWED_PERCENTILE_KEYS = new Set(['p50', 'p95', 'p99', 'p999', 'max']);
const ALLOWED_POINT_KEYS = new Set(['t', 'p50', 'p99', 'max']);
const ALLOWED_EVALS_KEYS = new Set(['round', 'recordedAt', 'tracks']);
const ALLOWED_TRACK_KEYS = new Set(['key', 'label', 'runs', 'avgSessionMinutes', 'phases']);
const ALLOWED_PHASE_KEYS = new Set(['key', 'label', 'seconds']);
const VALID_STAGE_KEYS = new Set(['ingestionToForecast', 'ingestionToExecution']);

function assertObject(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} must be a JSON object.`);
  }
  return value as Record<string, unknown>;
}

function assertKeys(obj: Record<string, unknown>, allowed: Set<string>, label: string) {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      throw new Error(`Unexpected key "${key}" in ${label}; refusing to import potential internals.`);
    }
  }
}

function assertFinite(value: unknown, label: string) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error(`${label} must be a non-negative finite number.`);
  }
}

function assertNullableFinite(value: unknown, label: string) {
  if (value !== null && (typeof value !== 'number' || !Number.isFinite(value) || value < 0)) {
    throw new Error(`${label} must be null or a non-negative finite number.`);
  }
}

function assertString(value: unknown, label: string) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${label} must be a non-empty string.`);
  }
}

function assertProvenance(obj: Record<string, unknown>, label: string) {
  assertString(obj.recordedAt, `${label}.recordedAt`);
  assertString(obj.commit, `${label}.commit`);
  assertString(obj.machine, `${label}.machine`);
}

function assertPercentiles(value: unknown, label: string) {
  const pct = assertObject(value, label);
  assertKeys(pct, ALLOWED_PERCENTILE_KEYS, label);
  for (const p of ['p50', 'p95', 'p99', 'max']) assertFinite(pct[p], `${label}.${p}`);
  if (pct.p999 !== undefined) assertFinite(pct.p999, `${label}.p999`);
}

export function validatePerformanceSnapshot(value: unknown): NightlyPerformanceSnapshot {
  const obj = assertObject(value, 'snapshot');
  assertKeys(obj, ALLOWED_TOP_KEYS, 'snapshot');
  if (obj.schemaVersion !== 2) throw new Error(`Unsupported schemaVersion: ${String(obj.schemaVersion)}`);
  assertString(obj.generatedAt, 'snapshot.generatedAt');

  if (!Array.isArray(obj.hardware) || obj.hardware.length === 0) {
    throw new Error('snapshot.hardware must be a non-empty array.');
  }
  for (const entry of obj.hardware) {
    const m = assertObject(entry, 'hardware[]');
    assertKeys(m, ALLOWED_MACHINE_KEYS, 'hardware[]');
    if (m.id !== 'mac-studio' && m.id !== 'macbook-pro') throw new Error(`Invalid machine id: ${String(m.id)}`);
    assertString(m.label, 'hardware[].label');
    assertString(m.role, 'hardware[].role');
    assertString(m.cpu, 'hardware[].cpu');
    assertFinite(m.cores, 'hardware[].cores');
    assertFinite(m.memoryGb, 'hardware[].memoryGb');
    if (m.storage !== undefined) assertString(m.storage, 'hardware[].storage');
  }

  const engine = assertObject(obj.engine, 'engine');
  assertKeys(engine, ALLOWED_ENGINE_KEYS, 'engine');
  assertProvenance(engine, 'engine');
  for (const field of [
    'captureDurationHours',
    'orderBookDeltas',
    'trades',
    'forecastPinnedMs',
    'backtestPinnedMs',
  ]) {
    assertFinite(engine[field], `engine.${field}`);
  }

  const pipeline = assertObject(obj.pipeline, 'pipeline');
  assertKeys(pipeline, ALLOWED_PIPELINE_KEYS, 'pipeline');
  assertProvenance(pipeline, 'pipeline');
  if (pipeline.source !== 'live-session' && pipeline.source !== 'forward-benchmark') {
    throw new Error(`Invalid pipeline.source: ${String(pipeline.source)}`);
  }
  for (const field of ['durationMinutes', 'watermarks', 'steadyStateDbReads']) {
    assertFinite(pipeline[field], `pipeline.${field}`);
  }
  if (pipeline.captureContext !== undefined) {
    const ctx = assertObject(pipeline.captureContext, 'pipeline.captureContext');
    assertKeys(ctx, ALLOWED_CAPTURE_CONTEXT_KEYS, 'pipeline.captureContext');
    for (const field of [
      'durationHours',
      'messagesCommitted',
      'rejected',
      'payloadBytes',
      'sustainedMsgsPerSec',
      'durableWriteP50Ms',
      'durableWriteP99Ms',
    ]) {
      assertFinite(ctx[field], `pipeline.captureContext.${field}`);
    }
  }
  if (!Array.isArray(pipeline.stages) || pipeline.stages.length !== 2) {
    throw new Error('pipeline.stages must contain exactly 2 stages (ingestionToForecast, ingestionToExecution).');
  }
  for (const rawStage of pipeline.stages) {
    const stage = assertObject(rawStage, 'pipeline.stages[]');
    assertKeys(stage, ALLOWED_STAGE_KEYS, 'pipeline.stages[]');
    if (typeof stage.key !== 'string' || !VALID_STAGE_KEYS.has(stage.key)) {
      throw new Error(`Invalid pipeline stage key: ${String(stage.key)}`);
    }
    assertString(stage.label, 'stage.label');
    assertString(stage.description, 'stage.description');
    if (stage.unit !== 'ms') throw new Error(`Invalid pipeline stage unit: ${String(stage.unit)}`);
    assertPercentiles(stage.totals, 'stage.totals');
    if (stage.orderAckMs !== undefined) assertPercentiles(stage.orderAckMs, 'stage.orderAckMs');
    if (!Array.isArray(stage.points)) {
      throw new Error(`stage "${stage.key}" points must be an array.`);
    }
    for (const rawPt of stage.points) {
      const pt = assertObject(rawPt, 'stage.points[]');
      assertKeys(pt, ALLOWED_POINT_KEYS, 'stage.points[]');
      assertFinite(pt.t, 'point.t');
      assertNullableFinite(pt.p50, 'point.p50');
      assertNullableFinite(pt.p99, 'point.p99');
      assertNullableFinite(pt.max, 'point.max');
    }
  }

  const evals = assertObject(obj.evals, 'evals');
  assertKeys(evals, ALLOWED_EVALS_KEYS, 'evals');
  assertFinite(evals.round, 'evals.round');
  assertString(evals.recordedAt, 'evals.recordedAt');
  if (!Array.isArray(evals.tracks) || evals.tracks.length === 0) {
    throw new Error('evals.tracks must be a non-empty array.');
  }
  for (const rawTrack of evals.tracks) {
    const track = assertObject(rawTrack, 'evals.tracks[]');
    assertKeys(track, ALLOWED_TRACK_KEYS, 'evals.tracks[]');
    if (track.key !== 'discovery' && track.key !== 'optimization') {
      throw new Error(`Invalid eval track key: ${String(track.key)}`);
    }
    if (track.label !== 'Discovery' && track.label !== 'Optimization') {
      throw new Error(`Invalid eval track label: ${String(track.label)}`);
    }
    assertFinite(track.runs, 'track.runs');
    assertFinite(track.avgSessionMinutes, 'track.avgSessionMinutes');
    if (!Array.isArray(track.phases)) throw new Error('track.phases must be an array.');
    for (const rawPhase of track.phases) {
      const ph = assertObject(rawPhase, 'track.phases[]');
      assertKeys(ph, ALLOWED_PHASE_KEYS, 'track.phases[]');
      assertString(ph.key, 'phase.key');
      assertString(ph.label, 'phase.label');
      assertFinite(ph.seconds, 'phase.seconds');
    }
  }

  const serialized = JSON.stringify(obj);
  const leaked = serialized.match(FORBIDDEN_TEXT);
  if (leaked) {
    throw new Error(`Forbidden token "${leaked[0]}" detected in performance snapshot; refusing import.`);
  }

  return obj as unknown as NightlyPerformanceSnapshot;
}

async function run(args: string[]) {
  const proc = Bun.spawn(args, { cwd: ROOT, stdout: 'inherit', stderr: 'inherit' });
  const code = await proc.exited;
  if (code !== 0) throw new Error(`Command failed (${code}): ${args.join(' ')}`);
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const skipBuild = args.includes('--skip-build');
  const sourceArg = args.find((a) => !a.startsWith('--'));
  const sourcePath = sourceArg ? path.resolve(process.cwd(), sourceArg) : DATA_PATH;

  const raw = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
  const snapshot = validatePerformanceSnapshot(raw);

  fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  fs.writeFileSync(DATA_PATH, `${JSON.stringify(snapshot, null, 2)}\n`);

  if (!skipBuild) {
    await run(['bun', 'run', 'build']);
  }
  console.log(`Synced Arcana nightly performance (${snapshot.generatedAt})`);
}
