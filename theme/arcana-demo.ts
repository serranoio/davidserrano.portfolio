/**
 * The Station of Arcana's demo run, as the portfolio shows it: a screen recording of Arcana's own
 * UI over the run `bun run verify demo` keeps (five hypotheses on synthetic DEMO-MARKET markets).
 * Each net return is the value Arcana's dashboard shows for that hypothesis; re-record and update
 * them together.
 */
export interface ArcanaDemoHypothesis {
  thesis: string;
  /** Net return of the hypothesis's shown backtest, as a fraction of starting capital. */
  netReturn: number;
}

export const arcanaDemo = {
  route: '/station-of-arcana',
  market: 'DEMO-MARKET',
  /** The introduction under the tagline, on /station-of-arcana and its homepage card. */
  introduction:
    'SpaceX built a space station with the scale to launch rockets that will take humanity to Mars. This is a quant research station that has the scale to launch trading strategies that will take me to financial freedom. I built the station; an agent handles the rest: it formulates the rocket specs; the hypothesis, builds them into rockets; trading strategies, and deploys the rockets to take me to Mars.',
  /** Says what the recording shows, under the video on /station-of-arcana. */
  caption:
    "A demo backtest on synthetic market data. It walks from the dashboard to the winning candidate on the research loop, then replays its backtest on DEMO-MARKET, so you can watch every trade as it happens.",
  video: {
    mp4: '/arcana-demo/backtest.mp4',
    poster: '/arcana-demo/poster.jpg',
  },
  hypotheses: [
    { thesis: 'Order-flow persistence', netReturn: 0.02 },
    { thesis: 'Liquidity absorption', netReturn: 0.0126 },
    { thesis: 'Correlated momentum', netReturn: 0.005 },
    { thesis: 'Demand saturation', netReturn: 0.0004 },
    { thesis: 'Momentum exhaustion', netReturn: -0.3793 },
  ] as readonly ArcanaDemoHypothesis[],
} as const;
