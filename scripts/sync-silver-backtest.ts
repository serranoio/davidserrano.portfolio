// Pass two JSON files from Arcana agent mode:
// hy trading backtest split inspect --run-id 39d465d3-5dc4-4cc1-a24f-fc518e94c68f --summary true | jq '.result.tables'
// hy experiment split list | jq the matching [split ID, protocol ID, allocation].
import { writeFileSync } from 'node:fs';
import { formatSignedPercent, formatSignedUsd, type NightlySummaryTable } from '../theme/data/arcana-returns';

const [tablesPath, allocationPath] = process.argv.slice(2);
const tables = await Bun.file(tablesPath).json();
const [splitId, protocol, allocation] = await Bun.file(allocationPath).json();
const table = tables.find((item: { frozen: boolean }) => item.frozen);
const training = table?.periods.training;
const validation = table?.periods.outOfSampleValidation;
if (splitId !== '5f79072b-2bff-4718-b88e-a80282a04fcc' || table?.forecastSplitRunId !== splitId ||
    protocol !== 'silver-15m-overnight-dec10-split-185' || table.stakeUsd !== 10 ||
    training.runId !== 'a626232d-63ea-450f-89ec-a1c02a89dba5' ||
    training.status !== 'completed' || validation.status !== 'completed' ||
    training.summary.marketsAppeared !== 868 || validation.summary.marketsAppeared !== 185 ||
    allocation.training.length !== 1 || allocation.outOfSampleValidation.length !== 1) {
  throw new Error('Expected the completed Silver F2 benchmark split with 868 training and 185 validation markets.');
}

function periodRows(summary: NightlySummaryTable, { start, end }: { start: string; end: string }) {
  if (!(Date.parse(start) < Date.parse(end)) || summary.realizedNetProfitMicros === null ||
      summary.netReturnPercent === null || summary.averageStakeUsedUsd === null ||
      summary.averageFillPriceUsd === null || summary.winRatePercent === null) {
    throw new Error('Incomplete Silver period results.');
  }
  return [
    ['Start date', start.slice(0, 10)],
    ['End date', end.slice(0, 10)],
    ['Traded', String(summary.traded)],
    ['Won', `${summary.won} (${summary.winRatePercent.toFixed(2)}%)`],
    ['Unfilled', String(summary.unfilled)],
    ['Filled contracts', (summary.filledContractsInHundredths / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })],
    ['Avg stake used', '$' + summary.averageStakeUsedUsd.toFixed(2)],
    ['Average fill price', '$' + summary.averageFillPriceUsd.toFixed(4)],
    ['Starting capital', '$' + (summary.startingCapitalMicros / 1e6).toFixed(2)],
    ['Net profit after fees', formatSignedUsd(summary.realizedNetProfitMicros)],
    ['Net return', formatSignedPercent(summary.netReturnPercent)],
  ];
}

const trainingRows = periodRows(training.summary, allocation.training[0]);
const validationRows = periodRows(validation.summary, allocation.outOfSampleValidation[0]);
const rows = trainingRows.map(([label, value], index) => [label, value, validationRows[index][1]]);
writeFileSync(new URL('../theme/data/silver-backtest.json', import.meta.url),
  JSON.stringify(rows, null, 2) + '\n');
