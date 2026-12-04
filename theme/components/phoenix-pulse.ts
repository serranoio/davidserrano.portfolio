/**
 * The pace of the fire as it leaves the bird: two beats of a heart. A strong
 * surge carries it most of the way, a breath is held, and a lighter beat
 * brings it home. Slow enough to follow with the eye.
 */
const LUB_REACH = 0.62;
const LUB_SECONDS = 0.44;
const HELD_SECONDS = 0.22;
const DUB_SECONDS = 0.4;
/** The second beat swells the fire less than the first. */
const DUB_STRENGTH = 0.7;

export const PULSE_SECONDS = LUB_SECONDS + HELD_SECONDS + DUB_SECONDS;

export interface PulseMoment {
  /** How far along its way the fire is, 0–1. */
  reach: number;
  /** How hard the heart has just beaten: 1 at the start of a surge, 0 while it is held. */
  beat: number;
}

/** How much a beat swells the running fire: 1 at rest, larger as the heart beats. */
const SWELL = 0.5;
export const swellOf = (beat: number) => 1 + SWELL * beat;

const _surge = (t: number) => 1 - (1 - t) ** 3;

/** Where the fire is, `seconds` after it left. */
export function pulseAt(seconds: number): PulseMoment {
  if (seconds <= 0) return { reach: 0, beat: 0 };
  if (seconds < LUB_SECONDS) {
    const t = seconds / LUB_SECONDS;
    return { reach: LUB_REACH * _surge(t), beat: 1 - t };
  }
  const dubFrom = LUB_SECONDS + HELD_SECONDS;
  if (seconds < dubFrom) return { reach: LUB_REACH, beat: 0 };
  const t = Math.min(1, (seconds - dubFrom) / DUB_SECONDS);
  return { reach: LUB_REACH + (1 - LUB_REACH) * _surge(t), beat: DUB_STRENGTH * (1 - t) };
}
