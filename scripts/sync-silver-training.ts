// Pipe agent-mode hy trading backtest inspect --summary true into this command.
import { writeFileSync } from 'node:fs';

const inspection = await Bun.stdin.json();
const periods = inspection.result?.periods;
const training = periods?.[0];
if (!inspection.ok || periods?.length !== 1 || training.period !== 'training' ||
    training.status !== 'completed') {
  throw new Error('Expected one completed training backtest.');
}

const { start, end } = training.range;
const { realizedNetProfitMicros, startingCapitalMicros, netReturnPercent,
  tradePlans, entryOrders, fills, filledContractsInHundredths } = training;
const metrics = { realizedNetProfitMicros, startingCapitalMicros, netReturnPercent,
  tradePlans, entryOrders, fills, filledContractsInHundredths };

if (!(Date.parse(start) <= Date.parse(end)) || !Object.values(metrics).every(Number.isFinite)) {
  throw new Error('Missing training dates or metrics.');
}

// Only public aggregates cross into the site bundle.
writeFileSync(new URL('../theme/data/silver-training.json', import.meta.url),
  JSON.stringify({ start, end, ...metrics }, null, 2) + '\n');
