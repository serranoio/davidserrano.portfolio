import { expect, test } from 'bun:test';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { ArcanaReturnsCard } from '../theme/components/arcana-returns-card';
import canary from '../theme/data/arcana-canary.json';

test('successive nightly syncs preserve the canary and show the cumulative account only after a later deployment', () => {
  const root = mkdtempSync(join(tmpdir(), 'canary-sync-'));
  const pinned = ['theme/data/arcana-canary.json', 'theme/data/silver-backtest.json'];
  try {
    for (const dir of ['scripts', 'theme/data', 'theme/content']) mkdirSync(join(root, dir), { recursive: true });
    for (const file of [...pinned, 'scripts/sync-arcana-returns.ts', 'theme/data/arcana-returns.ts', 'theme/content/resume.md']) {
      copyFileSync(join(import.meta.dir, '..', file), join(root, file));
    }
    const nightly = structuredClone(canary);
    for (const later of [false, true]) {
      if (later) nightly.account.deployments.push({
        ...canary.account.deployments[0], index: 2,
        startedAt: '2026-12-13T00:00:00.000Z', stoppedAt: '2026-12-13T01:00:00.000Z',
      });
      nightly.generatedAt = later ? '2026-12-14T00:00:00.000Z' : '2026-12-13T00:00:00.000Z';
      writeFileSync(join(root, 'input.json'), JSON.stringify(nightly));
      const sync = Bun.spawnSync(['bun', 'scripts/sync-arcana-returns.ts', 'input.json', '--skip-pdf'], { cwd: root });
      expect(sync.stderr.toString()).toBe('');
      expect(sync.exitCode).toBe(0);
      for (const file of pinned) {
        expect(readFileSync(join(root, file))).toEqual(readFileSync(join(import.meta.dir, '..', file)));
      }
      const snapshot = JSON.parse(readFileSync(join(root, 'theme/data/arcana-returns.json'), 'utf8'));
      const html = renderToStaticMarkup(<ArcanaReturnsCard snapshot={snapshot} />);
      expect(html.match(/Canary Deployment/g)).toHaveLength(1);
      expect(html).toContain('Silver — Backtest');
      expect(html).toContain('2026-11-23');
      expect(html).toContain('2026-12-08');
      expect(html).toContain('Training</th><th scope="col">Validation');
      expect(html).toContain('2026-12-08</td><td>2026-12-11');
      expect(html).toContain('226</td><td>53');
      expect(html).toContain('+130.24%</td><td>+1.26%');
      expect(html.includes('Latest Deployment')).toBe(later);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

import { validateSnapshot } from './sync-arcana-returns';

test('Latest and its group show exact outcomes without changing the pinned report', () => {
  const input = structuredClone(canary);
  input.generatedAt = '2026-12-14T00:00:00.000Z';
  const summary = Object.assign(input.account.summary, {
    attempts: 8, pending: 0, lost: 0, even: 0, unknown: 0, fillRatePercent: 50,
  });
  const pinned = renderToStaticMarkup(<ArcanaReturnsCard snapshot={validateSnapshot(input)} />);
  expect(pinned).toContain('data-arcana-latest="' + input.generatedAt + '"');
  expect(pinned).not.toContain('Latest Deployment');
  input.account.deployments.push({ ...input.account.deployments[0], index: 2, startedAt: input.generatedAt });
  const { points, netReturnPercent, realizedNetProfitMicros, maxDrawdownPercent } = input.account;
  const snapshot = validateSnapshot({ ...input, groups: [{ index: 1, hypotheses: [{
    index: 1, live: false, summary, points, netReturnPercent, realizedNetProfitMicros, maxDrawdownPercent,
  }] }] });
  const html = renderToStaticMarkup(<ArcanaReturnsCard snapshot={snapshot} />);
  expect(html.split('Latest Deployment')[1]).toContain('4 (50%)');
  expect(html.match(/>Break-even</g)).toHaveLength(2);
  expect(html.match(/>Pending</g)).toHaveLength(2);
  expect(html.match(/>Unknown</g)).toHaveLength(2);
  for (const bad of [{ pending: 1 }, { fillRatePercent: 42 }, { lost: 1 }, { unknown: undefined }, { secret: true }]) {
    expect(() => validateSnapshot({ ...input, account: { ...input.account, summary: { ...summary, ...bad } } })).toThrow();
  }
});
