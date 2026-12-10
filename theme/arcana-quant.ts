/**
 * The Quant loop on /house-of-arcana: the research loop's stages, each shown with Arcana's own screen, and the
 * returns that send an idea back to an earlier stage. One source for the loop map and its stack of stage cards.
 * Every screen comes from Arcana's `bun run verify demo` showcase runs (`showcase`, `showcase-paper`, `showcase-live`).
 * To re-shoot, in an Arcana checkout:
 *   bun run verify demo
 *   bun run product-runs open <showcase run>
 *   bun run arcana ui video --shots showcase<|-claim|-loop|-forecast|-tune|-trade|-sim-config> --url <ui>
 *   bun run arcana ui video --shots showcase<|-forecast-validate|-validate> --id splitRunId=<splitRunId> --url <ui>
 *   bun run arcana ui video --shots showcase-observe-market --id marketReport=<marketReport> --id marketTicker=<ticker> --url <ui>
 *   bun run arcana ui video --shots showcase-observe --id observeReport=<observeReport> --id marketTicker=<ticker> --url <ui>
 *   bun run arcana ui video --shots showcase-paper --id deploymentId=<paperDeploymentId> --url <ui>
 *   bun run arcana ui video --shots showcase-live --id deploymentId=<liveDeploymentId> --url <ui>
 * Copy .arcana/ui-videos/<name>.mp4 and <name>-poster.jpg here (stills: the poster as <name>.jpg), then update the
 * captions below from the new screens.
 */
export type ArcanaQuantMedia =
  | { kind: 'image'; src: string; alt: string; width?: number; height?: number; label?: string }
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
  /** Why the stage exists: what the stage before it left unproven. Leads the card. */
  why: string;
  text: string;
  /** One to three screens, in reading order. */
  media: readonly ArcanaQuantMedia[];
  /** A short factual line under the media. */
  caption?: string;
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
const image = (
  file: string,
  alt: string,
  options?: { width?: number; height?: number; label?: string },
): ArcanaQuantMedia => ({ kind: 'image', src: media(file), alt, ...options });

/** In forward order. Any stage may send an idea back; only what survives one stage reaches the next. */
export const arcanaQuantStages: readonly ArcanaQuantStage[] = [
  {
    id: 'observe',
    name: 'Observe',
    why: 'A pattern has to be found before it can be claimed.',
    text: 'An agent measures market behavior on Training markets only, before any claim is made.',
    media: [
      image(
        'observe-market.jpg',
        "Arcana's market-analysis chart of lastTradedYes on KXNBAFINAL-26-TRAIN, showing the YES contract price rising from $0.40 to $0.46 and $0.52 with no forecast drawn.",
        { width: 1280, height: 352, label: 'Market price · lastTradedYes' },
      ),
      image(
        'observe.jpg',
        "Arcana's market-analysis chart of orderFlowValue derived from KXNBAFINAL-26-TRAIN, rising from 0 to 0.6 alongside the market's moves.",
        { width: 1280, height: 352, label: 'Order-flow value · orderFlowValue' },
      ),
    ],
    caption: 'Top: the observed market, KXNBAFINAL-26-TRAIN, showing its traded YES price ($0.40 to $0.52) with no forecast. Bottom: orderFlowValue derived from that market (0 to 0.6).',
  },
  {
    id: 'claim',
    name: 'Claim',
    why: 'A pattern can only be tested once it is written as a claim that can fail.',
    text: 'Make a hypothesis, state the falsifiable claim, and record the parameters discovered for it.',
    media: [
      image(
        'claim.jpg',
        "Arcana's Research dashboard card for Order-flow persistence with More expanded: the claim and predicted behavior above its Forecast settings for candidate order-flow-persistence-forecast-baseline (responseDollars 0.05, liquidityWeight 0).",
      ),
    ],
    caption: 'Order-flow persistence with More expanded: the claim, its predicted behavior, and its forecast parameters (responseDollars 0.05, liquidityWeight 0).',
  },
  {
    id: 'forecast',
    name: 'Forecast & tune',
    why: 'Forecasting verifies the pattern keeps happening over time.',
    text: 'Create a forecast equation, replay historical market evidence, draw the forecast against every origin, and score it against what actually occurred on activated mean absolute error and activation rate. Then tune the equation’s parameters — the ones shown in the claim — or change the equation itself into a new lineage, as seen in the second screen.',
    media: [
      video('forecast', 'Arcana stepping the Order-flow persistence forecast through its origins on DEMO-MARKET'),
      image(
        'tune.jpg',
        "Arcana's research-loop graph: the Order-flow persistence forecast lineage marked \"Tuned lineage\", 3 candidates and 7 runs; the two tuned children's activated MAE of 0.03193 to 0.03789 above the winning baseline at $0.02724.",
      ),
    ],
    caption: 'The video steps the forecast through DEMO-MARKET one origin at a time. The graph shows its tuning lineage: 3 candidates across 7 runs. The baseline (responseDollars 0.05) scores $0.02724 activated MAE per YES contract; two tuned children (0.08 and 0.12) score worse at 0.03193–0.03789.',
  },
  {
    id: 'validate-forecast',
    name: 'Validate forecast',
    why: 'A tuned forecast may only fit the markets it was tuned on. A held-out period shows whether it does.',
    text: 'Training is done on some markets, and out-of-sample validation is scored on held-out data it never saw, to see whether the forecast equation holds up on the validation set.',
    media: [
      image(
        'forecast-validate.jpg',
        "Arcana's Verdict panel with Out-of-sample validation highlighted: $0.02701 activated MAE per YES contract at 40.0% activation across 70 forecast origins on 2 markets, beside Training's $0.02745 MAE at 28.8% activation across 104 origins.",
      ),
    ],
    caption: 'The Verdict panel with Out-of-sample validation highlighted. Across DEMO-MARKET and DEMO-MARKET-2 (60/40 split): Training scored $0.02745 activated MAE per YES contract at 28.8% activation (104 origins); Out-of-sample validation held up at $0.02701 MAE and 40.0% activation (70 origins).',
  },
  {
    id: 'backtest',
    name: 'Backtest',
    why: 'A correct forecast is not yet a profit. Backtesting adds simulated execution: fees, fills and capital limits.',
    text: 'Trade on the forecasts with fees, fills and capital limits simulated; rank sibling candidates, then validate the winner on the held-out period.',
    media: [
      video('trade', 'Arcana replaying the Order-flow persistence trading backtest on DEMO-MARKET, trade by trade'),
      image(
        'validate.jpg',
        "Arcana's Verdict Trading panel comparing Training (+$1.80, +0.18%, 4 of 21 trades won) beside Out-of-sample validation (+$18.19, +1.82%, 6 of 20 trades won) with both realized net-return curves.",
      ),
      image(
        'sim-config.jpg',
        "Arcana's executed simulation environment configuration: Capital & stopping ($1,000 starting capital, $0 stopping floor), Exposure & allocation (30% exposure pool, 10% per-trade share), Trade rules (1¢ minimum net gain, 60 s max quote age), and Execution & assumptions (1¢ quote tick, 2000 ms transport delay, 50 ms response delay, taker entry and exit fees).",
      ),
    ],
    caption: 'Training profit was $1.80 (+0.18%): 13 of 21 trades filled — 4 won, 5 lost, 4 broke even (8 unfilled). On the held-out validation period, profit was $18.19 (+1.82%): 12 of 20 trades filled — 6 won, 6 lost (8 unfilled). The third screen shows the executed simulation environment configuration.',
  },
  {
    id: 'paper',
    name: 'Paper',
    why: 'A backtest already knows how the market ended. Paper trading adds a live market that has not happened yet.',
    text: 'Trade the live market forward with simulated fills.',
    media: [video('paper', "Arcana's deployment page for the validated Order-flow persistence candidate's paper session on KXNBAFINAL-26-PAPER: its result, its session evidence and its trades")],
    caption: 'Paper session on KXNBAFINAL-26-PAPER: −$1.50 (−0.15%) after fees across 29 decisions — 5 entry orders, 1 filled and lost, 4 never filled. With zero admission lag, the same 29 decisions would have made +$1.74.',
  },
  {
    id: 'live',
    name: 'Live',
    why: 'Simulated fills are an estimate. Live trading adds real orders on the exchange.',
    text: "Send real orders to Kalshi's demo exchange for testing, and Kalshi's real exchange for the real deal.",
    media: [video('live', "Arcana's deployment page for the same candidate's live session on KXNBAFINAL-26-LIVE: its result, its session evidence and its trades")],
    caption: 'Live session on KXNBAFINAL-26-LIVE: −$2.32 (−0.23%) after fees across 11 decisions — 3 entry orders, 1 filled and lost, 2 never filled.',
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
  media: image(
    'loop.jpg',
    "Arcana's research-loop graph for Order-flow persistence: the forecast lineage (3 candidates, 7 runs), the winning baseline validated across Training and Out-of-sample validation, and the winning trading candidate's +$1.80 Training and +$18.19 Out-of-sample split backtests.",
  ),
  caption: "Arcana's own record of this loop.",
} as const satisfies { media: ArcanaQuantMedia; caption: string };

