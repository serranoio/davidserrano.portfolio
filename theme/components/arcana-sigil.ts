/**
 * A still rose sigil drawn from an identity, as Arcana marks a hypothesis card: the same identity always gives the
 * same mark. Mirrors Arcana's packages/ui/src/shared/hypothesis-sigil.helpers.ts and its rose-field seed layout, so a
 * stage here and a card in Arcana share one look; change both together.
 */
export type ArcanaSigilSeed = { x: number; y: number; r: number; lit: boolean };
export type ArcanaSigil = { viewBox: string; seeds: ArcanaSigilSeed[] };

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
/** The rose's full seed count sets its spacing, so a sigil's seeds sit as the homepage rose's do. */
const FULL_SEED_COUNT = 144;
const SEED_RANGE = { min: 13, span: 9 } as const;
const ARM_COUNTS = [3, 5] as const;
const SEED_WEIGHT = 1.4;

function _hash(identity: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < identity.length; index += 1) {
    hash ^= identity.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function _random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function _litArms(arms: number, random: () => number): Set<number> {
  const lit = new Set<number>();
  for (let arm = 0; arm < arms; arm += 1) if (random() < 0.5) lit.add(arm);
  if (lit.size === 0) lit.add(Math.floor(random() * arms));
  if (lit.size === arms) lit.delete(Math.floor(random() * arms));
  return lit;
}

export function arcanaSigil(identity: string): ArcanaSigil {
  const hash = _hash(identity);
  const random = _random(hash);
  const count = SEED_RANGE.min + (hash % SEED_RANGE.span);
  const arms = ARM_COUNTS[Math.floor(random() * ARM_COUNTS.length)]!;
  const lit = _litArms(arms, random);
  const rotation = random() * Math.PI * 2;
  const spacing = 1 / Math.sqrt(FULL_SEED_COUNT);
  const outer = spacing * Math.sqrt(count);
  const seedSize = Math.min(1, spacing * 0.36);
  const seeds = Array.from({ length: count }, (_, n) => {
    const angle = n * GOLDEN_ANGLE + rotation;
    const distance = spacing * Math.sqrt(n + 0.5);
    const depth = (Math.sin(angle) * distance) / outer;
    return {
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      r: seedSize * (0.7 + 0.3 * (depth + 1)) * SEED_WEIGHT,
      lit: lit.has(n % arms),
    };
  });
  const reach = outer + Math.max(...seeds.map((seed) => seed.r));
  const extent = (reach * 2).toFixed(4);
  return { viewBox: `${(-reach).toFixed(4)} ${(-reach).toFixed(4)} ${extent} ${extent}`, seeds };
}
