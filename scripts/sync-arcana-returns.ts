/**
 * Syncs a redacted nightly net return snapshot from The Station of Arcana into this portfolio:
 *   1. Validates the zero-internals schema (schemaVersion: 1).
 *   2. Overwrites theme/data/arcana-returns.json.
 *   3. Updates the first bullet under "### The Station of Arcana" in theme/content/resume.md.
 *   4. Rebuilds the site and reprints docs/public/resume.pdf + theme/content/resume.pdf.fingerprint
 *      unless `--skip-pdf` is passed.
 *
 *   bun run arcana:sync-returns [<snapshot.json>] [--skip-pdf]
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { formatResumeMetricsLine, type NightlyReturnsSnapshot } from '../theme/data/arcana-returns';

const ROOT = path.resolve(import.meta.dir, '..');
const DATA_PATH = path.join(ROOT, 'theme/data/arcana-returns.json');
const RESUME_PATH = path.join(ROOT, 'theme/content/resume.md');
const BUILD_DIR = path.join(ROOT, 'doc_build');

const ALLOWED_TOP_KEYS = new Set([
  'schemaVersion',
  'generatedAt',
  'account',
  'activeLiveHypotheses',
  'groups',
]);
const ALLOWED_GROUP_KEYS = new Set(['index', 'hypotheses']);
const ALLOWED_HYPOTHESIS_KEYS = new Set([
  'index',
  'live',
  'realizedNetProfitMicros',
  'netReturnPercent',
  'maxDrawdownPercent',
  'points',
  'summary',
]);
const OUTCOMES = ['attempts', 'pending', 'lost', 'even', 'unknown', 'fillRatePercent'];
const ALLOWED_SUMMARY_KEYS = new Set([
  ...OUTCOMES,
  'marketsAppeared',
  'traded',
  'won',
  'winRatePercent',
  'unfilled',
  'openTrades',
  'filledContractsInHundredths',
  'averageStakeUsedUsd',
  'averageFillPriceUsd',
  'startingCapitalMicros',
  'realizedNetProfitMicros',
  'netReturnPercent',
]);
const ALLOWED_POINT_KEYS = new Set(['at', 'realizedNetProfitMicros', 'netReturnPercent']);
const ALLOWED_FLOW_KEYS = new Set(['at', 'kind']);
const ALLOWED_DEPLOYMENT_KEYS = new Set([
  'index',
  'groupIndex',
  'hypothesisIndex',
  'startedAt',
  'stoppedAt',
]);

function assertKeys(obj: Record<string, unknown>, allowed: Set<string>, label: string) {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      throw new Error(`Unexpected key "${key}" in ${label}; refusing to import potential internals.`);
    }
  }
}

function assertSummary(value: unknown, label: string) {
  if (value === undefined || value === null) return;
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`Invalid summary in ${label}.`);
  }
  const fields = value as Record<string, unknown>;
  assertKeys(fields, ALLOWED_SUMMARY_KEYS, label);
  if (!OUTCOMES.some(key => key in fields)) return;
  const count = (key: string) => {
    const n = fields[key];
    if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) throw new Error(`Invalid ${label}.${key}`);
    return n;
  };
  const attempts = count('attempts');
  const filled = count('traded');
  const closed = count('won') + count('lost') + count('even');
  const matches = (rate: unknown, n: number, d: number) =>
    d === 0 ? rate === null : typeof rate === 'number' && Math.abs(rate - n / d * 100) < 1e-9;
  if (attempts !== count('pending') + count('unfilled') + filled ||
      filled !== closed + count('openTrades') + count('unknown') ||
      !matches(fields.fillRatePercent, filled, attempts) ||
      !matches(fields.winRatePercent, count('won'), closed)) {
    throw new Error(`Inconsistent ${label} outcomes`);
  }
}

export function validateSnapshot(value: unknown): NightlyReturnsSnapshot {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Snapshot must be a JSON object.');
  }
  const obj = value as Record<string, unknown>;
  assertKeys(obj, ALLOWED_TOP_KEYS, 'snapshot');
  if (obj.schemaVersion !== 1) throw new Error(`Unsupported schemaVersion: ${String(obj.schemaVersion)}`);
  if (typeof obj.generatedAt !== 'string') throw new Error('Snapshot missing generatedAt.');
  if (typeof obj.activeLiveHypotheses !== 'number') throw new Error('Snapshot missing activeLiveHypotheses.');
  if (!Array.isArray(obj.groups)) throw new Error('Snapshot missing groups array.');

  const account = obj.account as Record<string, unknown> | undefined;
  if (!account || typeof account !== 'object') throw new Error('Snapshot missing account.');
  if (account.status === 'available') {
    assertKeys(
      account,
      new Set([
        'status',
        'realizedNetProfitMicros',
        'netReturnPercent',
        'maxDrawdownPercent',
        'points',
        'capitalFlows',
        'deployments',
        'summary',
      ]),
      'account',
    );
    assertSummary(account.summary, 'account.summary');
    if (
      !Array.isArray(account.points) ||
      !Array.isArray(account.capitalFlows) ||
      !Array.isArray(account.deployments)
    ) {
      throw new Error('Available account must include points, capitalFlows, and deployments arrays.');
    }
    for (const p of account.points) assertKeys(p as Record<string, unknown>, ALLOWED_POINT_KEYS, 'account.points[]');
    for (const f of account.capitalFlows) {
      assertKeys(f as Record<string, unknown>, ALLOWED_FLOW_KEYS, 'account.capitalFlows[]');
    }
    for (const d of account.deployments) {
      const dep = d as Record<string, unknown>;
      assertKeys(dep, ALLOWED_DEPLOYMENT_KEYS, 'account.deployments[]');
      if (
        typeof dep.index !== 'number' ||
        (dep.groupIndex !== null && typeof dep.groupIndex !== 'number') ||
        (dep.hypothesisIndex !== null && typeof dep.hypothesisIndex !== 'number') ||
        typeof dep.startedAt !== 'string' ||
        (dep.stoppedAt !== null && typeof dep.stoppedAt !== 'string')
      ) {
        throw new Error('Invalid deployment span in account.deployments[].');
      }
    }
  } else if (account.status === 'unavailable') {
    assertKeys(account, new Set(['status', 'reason']), 'account');
  } else {
    throw new Error(`Invalid account.status: ${String(account.status)}`);
  }

  for (const group of obj.groups) {
    const g = group as Record<string, unknown>;
    assertKeys(g, ALLOWED_GROUP_KEYS, 'groups[]');
    if (!Array.isArray(g.hypotheses)) throw new Error('Group missing hypotheses array.');
    for (const hyp of g.hypotheses) {
      const h = hyp as Record<string, unknown>;
      assertKeys(h, ALLOWED_HYPOTHESIS_KEYS, 'groups[].hypotheses[]');
      if (!Array.isArray(h.points)) throw new Error('Hypothesis missing points array.');
      for (const p of h.points) {
        assertKeys(p as Record<string, unknown>, ALLOWED_POINT_KEYS, 'hypothesis.points[]');
      }
      assertSummary(h.summary, 'groups[].hypotheses[].summary');
    }
  }
  return obj as unknown as NightlyReturnsSnapshot;
}

export function updateResumeFirstArcanaBullet(resumeMarkdown: string, bulletLine: string): string {
  const lines = resumeMarkdown.split('\n');
  const headingIdx = lines.findIndex((line) => /^###\s+The Station of Arcana\b/.test(line));
  if (headingIdx < 0) {
    throw new Error('Could not find "### The Station of Arcana" heading in theme/content/resume.md.');
  }
  let nextSectionIdx = lines.findIndex(
    (line, idx) => idx > headingIdx && /^##\s|^###\s/.test(line),
  );
  if (nextSectionIdx < 0) nextSectionIdx = lines.length;
  const firstBulletIdx = lines.findIndex(
    (line, idx) => idx > headingIdx && idx < nextSectionIdx && /^[-*]\s+/.test(line),
  );
  if (firstBulletIdx < 0) {
    throw new Error('Could not find first bullet under "### The Station of Arcana" in theme/content/resume.md.');
  }
  lines[firstBulletIdx] = bulletLine;
  return lines.join('\n');
}

async function run(args: string[]) {
  const proc = Bun.spawn(args, { cwd: ROOT, stdout: 'inherit', stderr: 'inherit' });
  const code = await proc.exited;
  if (code !== 0) throw new Error(`Command failed (${code}): ${args.join(' ')}`);
}

async function reprintResumePdf() {
  await run(['bun', 'run', 'build']);
  const server = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    fetch(req) {
      const urlPath = decodeURIComponent(new URL(req.url).pathname);
      const candidates = [
        path.join(BUILD_DIR, urlPath === '/' ? 'index.html' : urlPath),
        path.join(BUILD_DIR, `${urlPath.replace(/\/$/, '')}.html`),
        path.join(BUILD_DIR, urlPath, 'index.html'),
      ];
      for (const filePath of candidates) {
        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          return new Response(Bun.file(filePath));
        }
      }
      return new Response('Not found', { status: 404 });
    },
  });
  try {
    await run(['bun', 'scripts/resume-pdf.ts', '--url', `http://127.0.0.1:${server.port}`]);
  } finally {
    server.stop(true);
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const skipPdf = args.includes('--skip-pdf');
  const sourceArg = args.find((a) => !a.startsWith('--'));
  const sourcePath = sourceArg ? path.resolve(process.cwd(), sourceArg) : DATA_PATH;

  const raw = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
  const snapshot = validateSnapshot(raw);

  fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  fs.writeFileSync(DATA_PATH, `${JSON.stringify(snapshot, null, 2)}\n`);

  const resumeBefore = fs.readFileSync(RESUME_PATH, 'utf8');
  const resumeAfter = updateResumeFirstArcanaBullet(resumeBefore, formatResumeMetricsLine(snapshot));
  fs.writeFileSync(RESUME_PATH, resumeAfter);

  if (!skipPdf) {
    await reprintResumePdf();
  }
  console.log(`Synced Arcana nightly returns (${snapshot.generatedAt})`);
}
