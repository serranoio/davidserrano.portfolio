/**
 * The Quant loop on /house-of-arcana: the research loop's stages, each shown with Arcana's own screen, and the
 * returns that send an idea back to an earlier stage. One source for the wide loop map and the narrow list.
 * Every screen is one example from one run, the `showcase` run Arcana's `bun run verify demo` keeps: the hypothesis
 * "Order-flow persistence" is observed and forecast on DEMO-MARKET, validated with DEMO-MARKET-2 held out, and its
 * validated candidate then trades paper and live on DEMO-MARKET-FORWARD, a fake Kalshi exchange's market that
 * follows DEMO-MARKET's pattern in real time. To re-shoot, in an Arcana checkout:
 *   bun run verify demo                          # prints the kept run; its ids are in the run's journey-outcome.json
 *   bun run product-runs open <showcase run>     # prints the ui URL
 *   bun run arcana ui video --shots showcase<|-claim|-loop|-forecast|-tune|-forecast-validate|-trade|-validate> --url <ui>
 *   bun run arcana ui video --shots showcase-observe --id observeReport=<observeReport> --url <ui>
 *   bun run arcana ui video --shots showcase-paper --id deploymentId=<paperDeploymentId> --url <ui>
 *   bun run arcana ui video --shots showcase-live --id deploymentId=<liveDeploymentId> --url <ui>
 * Copy .arcana/ui-videos/<name>.mp4 and <name>-poster.jpg here (stills: the poster as <name>.jpg; the showcase
 * list's backtest.mp4 and its poster go to /arcana-demo), then update the captions below from the new screens.
 */
export type ArcanaQuantMedia =
  | { kind: 'image'; src: string; alt: string }
  | { kind: 'video'; src: string; poster: string; label: string };

export type ArcanaQuantStageId =
  | 'observe'
  | 'claim'
  | 'forecast'
  | 'validate-forecast'
  | 'backtest'
  | 'paper'
  | 'live';

export interface ArcanaQuantStage {
  id: ArcanaQuantStageId;
  name: string;
  text: string;
  /** One or two screens, in reading order. */
  media: readonly ArcanaQuantMedia[];
  /** A short factual line under the media. */
  caption?: string;
  /** The Arcana CLI command that produced this stage's evidence. */
  command?: string;
}

/** A way back: the stage an idea leaves, the earlier (or same) stage it returns to, and why. */
export interface ArcanaQuantReturn {
  from: ArcanaQuantStageId;
  to: ArcanaQuantStageId;
  label: string;
}

const media = (file: string) => `/arcana-demo/quant/${file}`;
const video = (name: string, label: string): ArcanaQuantMedia => ({
  kind: 'video',
  src: media(`${name}.mp4`),
  poster: media(`${name}-poster.jpg`),
  label,
});
const image = (file: string, alt: string): ArcanaQuantMedia => ({ kind: 'image', src: media(file), alt });

/** In forward order. Any stage may send an idea back; only what survives one stage reaches the next. */
export const arcanaQuantStages: readonly ArcanaQuantStage[] = [
  {
    id: 'observe',
    name: 'Observe',
    text: 'An agent measures market behavior on Training markets only, before any claim is made.',
    media: [
      image('observe.jpg', "Arcana's market-analysis report: the orderFlowValue metric read on DEMO-MARKET, the one settled Training market, every 5 seconds, beside its protocol, Training cut and price source."),
    ],
    caption: 'One Training market, DEMO-MARKET, 58 ready readings. DEMO-MARKET-2, held out for validation, is never read here.',
    command: 'hy analysis metric',
  },
  {
    id: 'claim',
    name: 'Claim',
    text: 'State a falsifiable hypothesis: the thesis, the behavior it predicts, and why.',
    media: [
      image('claim.jpg', "Arcana's Research dashboard: the Order-flow persistence card marked \"The claim\", its thesis and predicted behavior, beside the Liquidity absorption card."),
    ],
  },
  {
    id: 'forecast',
    name: 'Forecast & tune',
    text: 'Replay market evidence, score every forecast against what the market did, and tune candidates.',
    media: [
      video('forecast', 'Arcana stepping the Order-flow persistence forecast through its origins on DEMO-MARKET'),
      image('tune.jpg', "Arcana's research-loop graph: the Order-flow persistence forecast lineage marked \"Tuned lineage\", 3 candidates and 7 runs; just below it the two tuned children's activated MAE of 0.05873 to 0.06896, above the baseline marked Candidate winner at 0.05516."),
    ],
    caption: 'The baseline responds 0.15 to flow, enough for a predicted move to cover fees. Two tuned children, responding 0.20 and 0.30, score worse: activated MAE 0.05873–0.06896 against $0.05516 per YES contract.',
    command: 'hy experiment run',
  },
  {
    id: 'validate-forecast',
    name: 'Validate forecast',
    text: 'Freeze the winning forecast and score it once on a held-out period.',
    media: [
      image('forecast-validate.jpg', "Arcana's Verdict panel, its forecast verdict marked: the Order-flow persistence forecast's Training activated MAE of $0.05516 per YES contract on DEMO-MARKET beside its out-of-sample validation MAE of $0.05516 on DEMO-MARKET-2, above the split timeline."),
    ],
    caption: 'Training on DEMO-MARKET $0.05516, held out on DEMO-MARKET-2 $0.05516 activated MAE per YES contract: the error did not grow on the market it never saw. DEMO-MARKET-2 mirrors DEMO-MARKET, so the two errors match.',
    command: 'hy experiment split run',
  },
  {
    id: 'backtest',
    name: 'Backtest',
    text: 'Trade on the forecasts with fees, fills and capital limits simulated; rank sibling candidates, then validate the winner on the held-out period.',
    media: [
      video('trade', 'Arcana replaying the Order-flow persistence trading backtest on DEMO-MARKET, trade by trade'),
      image('validate.jpg', "Arcana's research-loop graph: the trading candidate's Training and out-of-sample backtests marked \"Held-out split\", validated at +0.84% then +0.93% net return, the held-out backtest +$9.25."),
    ],
    caption: 'After Kalshi\'s taker fees: whole span +1.82% ($18.22) over 19 trades on both markets, 13 won. Split: Training on DEMO-MARKET +0.84%, held out on DEMO-MARKET-2 +0.93%. Synthetic demo markets.',
    command: 'hy trading backtest split run',
  },
  {
    id: 'paper',
    name: 'Paper',
    text: 'Trade the live market forward with simulated fills.',
    media: [video('paper', 'Arcana\'s deployment page for the validated Order-flow persistence candidate\'s paper session on DEMO-MARKET-FORWARD: its result, its session evidence and its trades')],
    caption: 'The validated candidate on DEMO-MARKET-FORWARD, a live market following DEMO-MARKET\'s pattern, paying the same fees. Made $5.71 (+0.57%): 3 entry orders, 2 filled and both won, 1 never filled. Replay matched its timed backtest, and with zero lag the same decisions would have made the same.',
    command: 'hy trading paper run',
  },
  {
    id: 'live',
    name: 'Live',
    text: "Send real orders to Kalshi's demo exchange (fake money), then replay the session and reconcile it with the account.",
    media: [video('live', "Arcana's deployment page for the same candidate's live session on DEMO-MARKET-FORWARD, on a fake Kalshi demo exchange: its result, its replay and wallet checks, and its one losing trade")],
    caption: 'The same candidate, then live on the same market: 7 decisions, 1 entry order, filled at the top of a rise and sold up to a cent lower, so −$1.22 (−0.12%) after fees. Replay reproduced every record and the wallet matched the exchange account. A fake exchange stands in for Kalshi demo here.',
    command: 'hy trading live run',
  },
];

export const arcanaQuantReturns: readonly ArcanaQuantReturn[] = [
  { from: 'claim', to: 'observe', label: 'Rejected: kept as evidence, back to observing' },
  { from: 'forecast', to: 'claim', label: 'No winner: new lineage or new claim' },
  { from: 'validate-forecast', to: 'forecast', label: 'Overshoots or thin evidence: tune again, or wait' },
  { from: 'backtest', to: 'backtest', label: 'Loses after fees: new trading candidate' },
  { from: 'paper', to: 'backtest', label: 'Diverges from the backtest: fix the simulator, re-run' },
  { from: 'live', to: 'paper', label: 'Simulation gap: fix the simulator, re-run paper' },
];

/** Arcana's own research-loop graph of this hypothesis, shown as the loop's overview. */
export const arcanaQuantOverview = {
  media: image('loop.jpg', "Arcana's research-loop graph for Order-flow persistence: the forecast lineage and its tuning cycle, the winning trading candidate with its paper session leading into its live session, and its validated Training and out-of-sample split."),
  caption: "Arcana's own record of this loop.",
} as const satisfies { media: ArcanaQuantMedia; caption: string };

export const DEFAULT_ARCANA_QUANT_STAGE: ArcanaQuantStageId = 'observe';
