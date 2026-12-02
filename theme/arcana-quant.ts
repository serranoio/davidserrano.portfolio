/**
 * The Quant loop on /house-of-arcana: the research loop's stages, each shown with Arcana's own screen, and the
 * returns that send an idea back to an earlier stage. One source for the wide loop map and the narrow list.
 * Every screen is one hypothesis, "Order-flow persistence", rendered by `bun run arcana ui video` from the three
 * runs Arcana's `bun run verify demo` keeps: `showcase` (synthetic DEMO-MARKET markets) and `showcase-paper`,
 * `showcase-live` (a fake Kalshi exchange streaming into a real capture). To re-shoot, in an Arcana checkout:
 *   bun run verify demo                          # prints each kept run and its `[journey] id name=value` lines
 *   bun run product-runs open <showcase run>     # prints the ui URL
 *   bun run arcana ui video --shots showcase-<claim|loop|forecast|tune|forecast-validate|trade|validate> --url <ui>
 *   bun run product-runs open <showcase-paper run>
 *   bun run arcana ui video --shots showcase-observe --id observeReport=<printed> --url <ui>
 *   bun run arcana ui video --shots showcase-paper --id deploymentId=<printed> --url <ui>
 *   bun run product-runs open <showcase-live run>
 *   bun run arcana ui video --shots showcase-live --id deploymentId=<printed> --url <ui>
 * Copy .arcana/ui-videos/<name>.mp4 and <name>-poster.jpg here (stills: the poster as <name>.jpg), then update the
 * captions below from the new screens.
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
      image('observe.jpg', "Arcana's market-analysis report: the orderFlowValue metric read on the one settled Training market, KXNBAFINAL-26-TRAIN, every 5 seconds, beside its protocol, Training cut and price source."),
    ],
    caption: 'One Training market, 8 ready readings. The open market the session will trade is never read here.',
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
      image('tune.jpg', "Arcana's research-loop graph: the Order-flow persistence forecast lineage marked \"Tuned lineage\", 3 candidates and 7 runs; just below it the two tuned children's activated MAE of 0.03193 to 0.03789, above the baseline marked Candidate winner at 0.02724."),
    ],
    caption: 'Two tuned children, responding 0.08 and 0.12 instead of 0.05, score worse than the baseline: activated MAE 0.03193–0.03789 against $0.02724 per YES contract.',
    command: 'hy experiment run',
  },
  {
    id: 'validate-forecast',
    name: 'Validate forecast',
    text: 'Freeze the winning forecast and score it once on a held-out period.',
    media: [
      image('forecast-validate.jpg', "Arcana's Verdict panel, its forecast verdict marked: the Order-flow persistence forecast's Training activated MAE of $0.02745 per YES contract beside its out-of-sample validation MAE of $0.02701, above the 60/40 split timeline."),
    ],
    caption: 'Training $0.02745, held out $0.02701 activated MAE per YES contract on a 60/40 split: the error did not grow on data it never saw.',
    command: 'hy experiment split run',
  },
  {
    id: 'backtest',
    name: 'Backtest',
    text: 'Trade on the forecasts with fees, fills and capital limits simulated; rank sibling candidates, then validate the winner on the held-out period.',
    media: [
      video('trade', 'Arcana replaying the Order-flow persistence trading backtest on DEMO-MARKET, trade by trade'),
      image('validate.jpg', "Arcana's research-loop graph: the trading candidate's Training and out-of-sample backtests marked \"Held-out split\", validated at +0.18% then +1.82% net return, the held-out backtest +$18.19."),
    ],
    caption: 'Whole span +2.00% ($19.99) over 41 trades. On the 60/40 split: Training +0.18%, held out +1.82%. Synthetic demo markets.',
    command: 'hy trading backtest split run',
  },
  {
    id: 'paper',
    name: 'Paper',
    text: 'Trade the live market forward with simulated fills.',
    media: [video('paper', 'Arcana\'s deployment page for an Order-flow persistence paper session: its result, its session evidence and its trades on the forward market')],
    caption: 'Lost $4.52 (−0.45%): 6 approved entries, 5 trades, 3 lost and 2 won. Replay matched its timed backtest, and with zero lag the same decisions would have made $0.77: the gap is latency. Back to Backtest.',
    command: 'hy trading paper run',
  },
  {
    id: 'live',
    name: 'Live',
    text: "Send real orders to Kalshi's demo exchange (fake money), then replay the session and reconcile it with the account.",
    media: [video('live', "Arcana's deployment page for an Order-flow persistence live session on a fake Kalshi demo exchange: its result, its replay and wallet checks, and its one filled trade")],
    caption: 'Lost $2.01 (−0.20%): 3 entry orders, 1 filled. Replay reproduced every record and the wallet matched the exchange account. A fake exchange stands in for Kalshi demo here.',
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
  media: image('loop.jpg', "Arcana's research-loop graph for Order-flow persistence: the forecast lineage and its tuning cycle, the winning candidate's backtests, and its validated Training and out-of-sample split."),
  caption: "Arcana's own record of this loop.",
} as const satisfies { media: ArcanaQuantMedia; caption: string };

export const DEFAULT_ARCANA_QUANT_STAGE: ArcanaQuantStageId = 'observe';
