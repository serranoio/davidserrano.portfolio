/**
 * Public, zero-internals nightly net return snapshot exported from The Station of Arcana
 * (`bun run returns:nightly`). No hypothesis names, claims, group names, tickers, or balances
 * ever cross into this contract.
 */

export interface NightlyReturnPoint {
  at: string;
  realizedNetProfitMicros: number;
  netReturnPercent: number;
}

export interface NightlyCapitalFlow {
  at: string;
  kind: 'deposit' | 'withdrawal';
}

export interface NightlyDeploymentSpan {
  index: number;
  groupIndex: number | null;
  hypothesisIndex: number | null;
  startedAt: string;
  stoppedAt: string | null;
}

export interface NightlySummaryTable {
  attempts?: number;
  pending?: number;
  lost?: number;
  even?: number;
  unknown?: number;
  fillRatePercent?: number | null;
  marketsAppeared: number;
  traded: number;
  won: number;
  winRatePercent: number | null;
  unfilled: number;
  openTrades: number;
  filledContractsInHundredths: number;
  averageStakeUsedUsd: number | null;
  averageFillPriceUsd: number | null;
  startingCapitalMicros: number;
  realizedNetProfitMicros: number | null;
  netReturnPercent: number | null;
}

export interface NightlyReturnCurve {
  realizedNetProfitMicros: number;
  netReturnPercent: number;
  maxDrawdownPercent: number;
  points: readonly NightlyReturnPoint[];
  capitalFlows: readonly NightlyCapitalFlow[];
  deployments: readonly NightlyDeploymentSpan[];
  summary?: NightlySummaryTable | null;
}

export type NightlyAccountSnapshot =
  | ({ status: 'available' } & NightlyReturnCurve)
  | { status: 'unavailable'; reason: 'noFunding' | 'credentialsMissing' | 'readFailed' };

export interface NightlyRedactedHypothesis {
  index: number;
  live: boolean;
  realizedNetProfitMicros: number;
  netReturnPercent: number;
  maxDrawdownPercent: number;
  points: readonly NightlyReturnPoint[];
  summary?: NightlySummaryTable | null;
}

export interface NightlyRedactedGroup {
  index: number;
  hypotheses: readonly NightlyRedactedHypothesis[];
}

export interface NightlyReturnsSnapshot {
  schemaVersion: 1;
  generatedAt: string;
  account: NightlyAccountSnapshot;
  activeLiveHypotheses: number;
  groups: readonly NightlyRedactedGroup[];
}

export function formatSignedPercent(value: number): string {
  const formatted = `${Math.abs(value).toFixed(2)}%`;
  if (!/[1-9]/.test(formatted)) return '0.00%';
  return `${value > 0 ? '+' : '−'}${formatted}`;
}

export function formatSignedUsd(micros: number): string {
  const abs = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(micros) / 1_000_000);
  if (abs === '$0.00') return '$0.00';
  return `${micros > 0 ? '+' : '−'}${abs}`;
}

export function formatMaxDrawdown(value: number): string {
  return value > 0 ? `−${value.toFixed(2)}%` : '0.00%';
}

export function returnTone(value: number): 'positive' | 'negative' | 'neutral' {
  return value > 0 ? 'positive' : value < 0 ? 'negative' : 'neutral';
}

export function formatDeploymentLabel(span: NightlyDeploymentSpan): string {
  if (span.groupIndex !== null && span.hypothesisIndex !== null) {
    return `Group ${String(span.groupIndex).padStart(2, '0')} · ${String(span.hypothesisIndex).padStart(2, '0')}`;
  }
  return `Hypothesis ${String(span.index).padStart(2, '0')}`;
}

export function formatResumeMetricsLine(snapshot: NightlyReturnsSnapshot): string {
  const date = snapshot.generatedAt.slice(0, 10);
  const liveLabel =
    snapshot.activeLiveHypotheses === 1
      ? '1 live hypothesis'
      : `${snapshot.activeLiveHypotheses} live hypotheses`;
  if (snapshot.account.status === 'available') {
    const a = snapshot.account;
    const distinctDeployed = new Set(a.deployments.map((d) => d.index)).size;
    const activeDeployed = new Set(
      a.deployments.filter((d) => d.stoppedAt === null).map((d) => d.index),
    ).size;
    const deployedSummary =
      distinctDeployed > 0
        ? `${distinctDeployed} ${distinctDeployed === 1 ? 'hypothesis' : 'hypotheses'} deployed in period (${activeDeployed} active)`
        : liveLabel;
    return `- **Live account (nightly):** Net return **${formatSignedPercent(a.netReturnPercent)}** (TWR) · Realized PnL **${formatSignedUsd(a.realizedNetProfitMicros)}** · Max drawdown **${formatMaxDrawdown(a.maxDrawdownPercent)}** · **${deployedSummary}** (${date}).`;
  }
  return `- **Live account (nightly):** Automated nightly net return, realized PnL, and max drawdown tracking ready (${liveLabel}); hot forecast **5.24 s**, hot backtest **107.4 s** over 5.4M order-book updates.`;
}
