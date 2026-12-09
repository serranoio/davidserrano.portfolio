// The life mission's opening scene: the sun coming up over still water, in
// the same night the rose sits in. Angles are radians of the view.
export const SUNRISE = {
  // Vertical field of view, degrees.
  fov: 46,
  // How far down the screen the horizon sits: the golden section.
  horizonAt: 0.618,
  // Where the title's centre sits: the same section, from the other end.
  titleAt: 0.382,
  // The sun is drawn about four times its true size, so it reads as a body
  // rather than a point.
  sunRadius: 0.035,
  // The sun's centre against the horizon, from arrival to the end of the
  // section's scroll: its upper limb already showing, then clear of the water
  // and still under the title.
  elevationRange: [-0.016, 0.06] as const,
  // How much of the night's stars are left, across the same scroll.
  starOpacityRange: [0.9, 0.18] as const,
  // The warm wash the dawn lays over the night sky (sky-dome's tint).
  skyTintRange: [0.003, 0.012] as const,
  // How far the glow follows the shared breath (0-1).
  breathDepth: 0.08,
  // How far from the eye the mission's words stand (world units), set so they
  // read at the size the rose's preface does on the same screen.
  textDistance: { wide: 3.4, narrow: 4.6 },
  // Seconds the words take to appear once the scene is arrived at.
  textFadeSeconds: 2.4,
  // The night's dark, soft behind the words, so they still read where they
  // cross the sun: how strong it is, and its reach as a share of the type size.
  textShade: { opacity: 0.42, blur: 0.7 },
  // Ripple travel, units per second.
  rippleSpeed: 0.12,
  // How dark the unlit city is against the night's horizon colour (0-1).
  cityShade: 0.45,
  // How quickly a turn of the view settles after the drag lets go (0-1 per
  // frame, as the rose's).
  turnDamping: 0.05,
} as const;
