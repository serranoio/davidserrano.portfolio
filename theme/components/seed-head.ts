// A seed head, as a rose or a sunflower lays one down: each seed turns the
// golden angle from the last and sits a little further out (Vogel's model:
// angle n·θ, radius c·√n). The spiral arms are not drawn; they follow.

/** 360° / φ², the turn between one seed and the next. */
export const GOLDEN_ANGLE_DEG = 137.508;

/** A Fibonacci count, so the arms close into whole spirals (8 one way, 13 the other). */
export const SEED_COUNT = 55;

/** The seeds a waiting lane shows; a Fibonacci count again. */
export const INNER_SEED_COUNT = 13;

/** The seeds a waiting lane shows when it is hovered or focused. */
export const MID_SEED_COUNT = 34;

/** Half the side of the square viewBox the head is laid out in, centred on 0,0. */
export const SEED_HEAD_EXTENT = 50;

// Seeds grow as they move outward, from the newest at the centre to the
// oldest at the rim (viewBox units).
const SEED_RADIUS_INNER = 1.5;
const SEED_RADIUS_OUTER = 3.1;

export type SeedRing = 'inner' | 'mid' | 'outer';

export interface Seed {
  /** 1 at the centre, counting outward. */
  index: number;
  x: number;
  y: number;
  radius: number;
  ring: SeedRing;
}

function _ringOf(index: number): SeedRing {
  if (index <= INNER_SEED_COUNT) return 'inner';
  if (index <= MID_SEED_COUNT) return 'mid';
  return 'outer';
}

export function seedHead(count: number = SEED_COUNT): Seed[] {
  // The outermost seed's rim touches the edge of the viewBox.
  const spread = (SEED_HEAD_EXTENT - SEED_RADIUS_OUTER) / Math.sqrt(count);
  const round = (value: number) => Math.round(value * 100) / 100;
  return Array.from({ length: count }, (_, i) => {
    const index = i + 1;
    const angle = (index * GOLDEN_ANGLE_DEG * Math.PI) / 180;
    const distance = spread * Math.sqrt(index);
    const growth = Math.sqrt(index / count);
    return {
      index,
      x: round(distance * Math.cos(angle)),
      y: round(distance * Math.sin(angle)),
      radius: round(SEED_RADIUS_INNER + (SEED_RADIUS_OUTER - SEED_RADIUS_INNER) * growth),
      ring: _ringOf(index),
    };
  });
}

export const SEED_HEAD_VIEW_BOX = `${-SEED_HEAD_EXTENT} ${-SEED_HEAD_EXTENT} ${SEED_HEAD_EXTENT * 2} ${SEED_HEAD_EXTENT * 2}`;
