import rawPerformance from './data/arcana-performance.json';
import { formatHardwareLine, type NightlyPerformanceSnapshot } from './data/arcana-performance';

const performanceSnapshot = rawPerformance as NightlyPerformanceSnapshot;

/**
 * The House of Arcana's engineering: the Software Factory, three layers in a loop (agents write changes, proof
 * decides which get in, the tech stack runs and produces the evidence the next change starts from), with the human
 * at its centre, prompting the agents and reviewing the proof. Facts come from the Arcana repository
 * (docsite/docs/architecture/tech-stack.md, guardrails.md, .agents/skills); hardware is synced nightly in
 * theme/data/arcana-performance.json.
 */
export type ArcanaLayerId = 'human' | 'tech-stack' | 'proof' | 'agents';
/** The layers on the loop; the human sits inside it. */
export type ArcanaRingLayerId = Exclude<ArcanaLayerId, 'human'>;

export interface ArcanaLayerGroup {
  label: string;
  items: readonly string[];
}

export interface ArcanaLayer {
  id: ArcanaLayerId;
  name: string;
  /** What the layer is for, in one line. */
  purpose: string;
  groups: readonly ArcanaLayerGroup[];
}

export interface ArcanaLayerEdge {
  from: ArcanaLayerId;
  to: ArcanaLayerId;
  label: string;
}

export const arcanaLayers: readonly ArcanaLayer[] = [
  {
    id: 'human',
    name: 'Human',
    purpose: 'Sets the direction, owns standing preferences, and judges the proof.',
    groups: [
      {
        label: 'Directing',
        items: [
          'T3 Code',
          'cmux',
          '19 Brain entries (.agents/brain/) encoding standing preferences for plan and build',
        ],
      },
      {
        label: 'Reviewing',
        items: [
          'Every implementation thread ends with Verification and Proposed changes — the reply is the verdict',
          'Scenario journeys watched in a real browser against specified acceptance criteria',
          'Glossary and architecture guardrails on the Rspress 2 docsite',
        ],
      },
    ],
  },
  {
    id: 'agents',
    name: 'Agents',
    purpose: 'Who builds and operates it, and what keeps them honest.',
    groups: [
      {
        label: 'Contract',
        items: [
          'AGENTS.md operating contract and .agents/brain/ preferences read before plan and build',
          'Thread-ending Verification table and Proposed changes for rules, skills, or docs',
        ],
      },
      {
        label: 'Skills',
        items: [
          '9 hypothesis-research and grading skills: discover, optimize, calibrate, grade',
          '3 unattended operator skills: ingestion, demo-live trading, 24 h demo-soak',
          '5 engineering skills: strategy-kernel implementation, review, wrap-up gate, walkthrough, Kalshi spec update',
        ],
      },
      {
        label: 'Workflow',
        items: [
          'One worktree and isolated database stack per task (bun run worktree:new + stores)',
          'One squash commit per task, then full worktree and namespace cleanup',
          'Maintained CLI commands only — never throwaway scripts (ARCH-GR-039)',
        ],
      },
    ],
  },
  {
    id: 'proof',
    name: 'Proof',
    purpose: 'What decides whether a change earns main.',
    groups: [
      {
        label: 'Rules',
        items: [
          '158 guardrails across 9 families (36 ARCH-GR roots), each with review-fails and required proof',
          'Documentation-first, code-final: every durable term lives in the glossary before code ships',
          'Specification by example: features start as scenarios with executable acceptance criteria',
        ],
      },
      {
        label: 'Enforcement',
        items: [
          'bun run verify merge: import-graph test selection, carry-forward LEDGER, and load-aware capture protection',
          '11 named layers: normal · UI · E2E · eval · scale · performance · demo · prod-smoke · demo-live · demo-load · demo-soak',
          'Static checks: bun check · Oxlint arcana/* guardrails · knip · jscpd · lit-analyzer · check:glossary',
        ],
      },
      {
        label: 'Evidence',
        items: [
          'Synthetic markets and a Fake Exchange acting out every scenario, including live order reconciliation',
          'Headless, watched, and recorded UI journeys through the real CLI and browser',
          'Showcase demo run, real-model skill evals, and published performance reports',
        ],
      },
    ],
  },
  {
    id: 'tech-stack',
    name: 'Tech Stack',
    purpose: 'What runs, all locally.',
    groups: [
      {
        label: 'Runtime',
        items: [
          'Bun 1.4.4 (runtime, bundler, test runner, and bun check typechecker)',
          'TypeScript 6 · Turborepo monorepo · arcana CLI',
        ],
      },
      {
        label: 'Data',
        items: [
          'Kalshi REST + WebSocket clients generated from OpenAPI / AsyncAPI specs',
          'ClickHouse 26 market capture (RowBinary over HTTP)',
          'PostgreSQL 18 control plane · SQLite research stores · Drizzle · Zod',
        ],
      },
      {
        label: 'Interface',
        items: [
          'Lit 3 · Web Awesome · uPlot',
          'Single Bun.serve UI host',
          'Rspress 2 docsite with Mermaid diagrams and optional Tailscale preview',
        ],
      },
      {
        label: 'Hardware',
        items: performanceSnapshot.hardware.map(formatHardwareLine),
      },
    ],
  },
];

/** The loop, in reading order. */
export const arcanaLayerEdges: readonly (ArcanaLayerEdge & { from: ArcanaRingLayerId; to: ArcanaRingLayerId })[] = [
  { from: 'agents', to: 'proof', label: 'write every change' },
  { from: 'proof', to: 'tech-stack', label: 'squash to main' },
  { from: 'tech-stack', to: 'agents', label: 'evidence for the next change' },
];

/** Where the human touches the loop: prompting the agents, and reviewing the proof. */
export const arcanaHumanEdges: readonly ArcanaLayerEdge[] = [
  { from: 'human', to: 'agents', label: 'prompts' },
  { from: 'proof', to: 'human', label: 'scenarios and proofs to review' },
];

/** The page opens on the human, who starts every change. */
export const DEFAULT_ARCANA_LAYER: ArcanaLayerId = 'human';
