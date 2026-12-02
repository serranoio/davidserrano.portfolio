/**
 * The Quant loop on /house-of-arcana: the research loop's stages, each shown with Arcana's own screen, and the
 * returns that send an idea back to an earlier stage. One source for the wide loop map and the narrow list.
 * The media are `bun run arcana ui video` renders (shot lists `showcase-*`) of the runs Arcana's `bun run verify demo`
 * keeps, on synthetic DEMO-MARKET and fake-exchange markets, all for one hypothesis, "Order-flow persistence".
 * Re-render the media and the captions below together.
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
      image('observe.jpg', "Arcana's Research page: metric measurements for the Order-flow persistence hypothesis on Training markets."),
    ],
    command: 'hy analysis metric',
  },
  {
    id: 'claim',
    name: 'Claim',
    text: 'State a falsifiable hypothesis: the thesis, the behavior it predicts, and why.',
    media: [
      image('claim.jpg', "Arcana's Research dashboard: the Order-flow persistence hypothesis card, outlined, beside Liquidity absorption and Correlated momentum, each with its backtest net return and return chart."),
    ],
  },
  {
    id: 'forecast',
    name: 'Forecast & tune',
    text: 'Replay market evidence, score every forecast against what the market did, and tune candidates.',
    media: [
      video('forecast', 'Arcana stepping the Order-flow persistence forecast through its origins on DEMO-MARKET'),
      image('tune.jpg', "Arcana's Research page: Order-flow persistence forecast candidates compared by score."),
    ],
    command: 'hy experiment run',
  },
  {
    id: 'validate-forecast',
    name: 'Validate forecast',
    text: 'Freeze the winning forecast and score it once on a held-out period.',
    media: [
      image('forecast-validate.jpg', "Arcana's Research page: the frozen Order-flow persistence forecast scored on Training and on the held-out validation period."),
    ],
    command: 'hy experiment split run',
  },
  {
    id: 'backtest',
    name: 'Backtest',
    text: 'Trade on the forecasts with fees, fills and capital limits simulated; rank sibling candidates, then validate the winner on the held-out period.',
    media: [
      video('trade', 'Arcana replaying the Order-flow persistence trading backtest on DEMO-MARKET, trade by trade'),
      image('validate.jpg', "Arcana's Verdict for Order-flow persistence: Training, 0.18% net return over 21 trades, beside out-of-sample validation, 1.82% net return over 20 trades, each with its realized return chart."),
    ],
    caption: 'Training 0.18% net return; out-of-sample validation 1.82%. A 60/40 split on synthetic demo markets.',
    command: 'hy trading backtest split run',
  },
  {
    id: 'paper',
    name: 'Paper',
    text: 'Trade the live market forward with simulated fills.',
    media: [video('paper', 'Arcana running an Order-flow persistence paper session forward, with simulated fills')],
    command: 'hy trading paper run',
  },
  {
    id: 'live',
    name: 'Live',
    text: "Send real orders to Kalshi's demo exchange (fake money), then replay the session and reconcile it with the account.",
    media: [video('live', "Arcana running an Order-flow persistence live session against Kalshi's demo exchange")],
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
  media: image('loop.jpg', "Arcana's research-loop graph for the Order-flow persistence hypothesis: its stages and the runs recorded at each."),
  caption: "Arcana's own record of this loop.",
} as const satisfies { media: ArcanaQuantMedia; caption: string };

export const DEFAULT_ARCANA_QUANT_STAGE: ArcanaQuantStageId = 'observe';
