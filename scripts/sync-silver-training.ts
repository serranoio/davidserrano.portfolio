// bun scripts/sync-silver-training.ts <Arcana checkout>
// The original split survives as verbatim inspection output in the Silver track.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const track = join(process.argv[2], 'packages/hypothesis-research/hypotheses/silver-15m-absorbed-flow');
const results = readFileSync(join(track, 'results.md'), 'utf8');
const declarations = readFileSync(join(track, 'declarations.md'), 'utf8');
const split = 'f5766226-9257-4599-87ff-d46c58ae07f3';
const table = results.split(split + '`, verbatim)')[1]?.split('```text')[1]?.split('```')[0];
const pool = declarations.split('\n').find(line => line.includes('Training Pool (Stages 1 & 2)'));
const dates = pool?.match(/\d{4}-\d{2}-\d{2}(?=T)/g);
if (!table || dates?.length !== 2 || !table.includes('Training            Out-of-sample validation')) {
  throw new Error('Missing frozen Silver split or training pool dates');
}

function trainingValue(label: string) {
  const row = table?.split('\n').find(line => line.startsWith(label + '  '));
  const value = row?.slice(label.length).trim().split(/\s{2,}/)[0];
  if (!value || !/^[+-]?\$?[\d,]+(\.\d+)?%?$/.test(value)) throw new Error('Invalid training row: ' + label);
  return value;
}

if (trainingValue('Markets appeared') !== '868' || !pool?.includes('`868`')) {
  throw new Error('Unexpected Silver training population');
}
const rows = [
  ['Start date', dates[0]],
  ['End date', dates[1]],
  ...['Traded', 'Settled on the call', 'Filled contracts', 'Avg stake used',
    'Average fill price', 'Starting capital', 'Net profit after fees', 'Net return']
    .map(label => [label, trainingValue(label)]),
];
writeFileSync(new URL('../theme/data/silver-training.json', import.meta.url),
  JSON.stringify(rows, null, 2) + '\n');
