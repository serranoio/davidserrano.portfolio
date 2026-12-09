import { css, unsafeCSS } from 'lit';
import { skyEdge, skyHorizon } from './sky.styles';

// The photograph has no frame. Two fades intersected, each reaching nothing
// at its edge, dissolve it into the night on every side: the words read on
// the night at the left, and the figure stands at the right of the opaque middle.
// Mask colours are alpha only.
const photoFade = css`linear-gradient(
    to right,
    transparent,
    black 38%,
    black 93%,
    transparent
  ),
  linear-gradient(to bottom, transparent, black 22%, black 66%, transparent 97%)`;

// The night laid over the photograph at a given strength, where words sit on it.
const nightOverPhoto = (percent: number) => unsafeCSS(`color-mix(in srgb, var(--color-bg) ${percent}%, transparent)`);

export default css`
  :host {
    /* The lanes are lit in Arcana red, at its night value: the hero is night
       in both themes. */
    --lane-accent: var(--arcana-red-night);
    /* Small capitals in the pure red fall short of 4.5:1 on the night, so the
       words take a little of the text colour; lines stay pure. */
    --lane-accent-text: color-mix(in srgb, var(--lane-accent) 80%, var(--color-text));
    display: block;
    position: relative;
    width: 100%;
    /* Same night as the rose below: it deepens toward the foot of the
       section and returns to the shared edge colour where the two meet. */
    background: linear-gradient(
      to bottom,
      ${skyEdge} 0%,
      ${skyEdge} 30%,
      ${skyHorizon} 78%,
      ${skyEdge} 100%
    );
    color: var(--color-text);
    font-family: var(--font-body);
  }

  /* The whole screen: the nav floats on it (theme/nav.css), so the lanes at
     its foot are in view on arrival instead of below the fold. */
  .first-screen {
    position: relative;
    display: flex;
    flex-direction: column;
    min-height: 100svh;
  }

  /* The next screen down, on the way to the rose: a word about the music,
     and an arrow swept toward the bottom-right corner where the music button
     floats. While it shows, that button bounces (music-invite.ts). */
  .music-invite {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: center;
    gap: 0.5rem 1rem;
    margin: 0;
    padding: clamp(5rem, 16vh, 9rem) 1.5rem;
    text-align: center;
    font-family: var(--font-title, 'Cormorant Garamond', Georgia, serif);
    font-size: clamp(1.3rem, 1.8vw, 1.6rem);
    font-style: italic;
    line-height: 1.4;
  }

  /* The words on the way down to the rose are dim, and glisten: a narrow
     band of light crosses the letters now and then, then they rest. The
     gradient is wider than the words, so at rest only its dim part shows. */
  .music-invite > span {
    --glisten-rest: color-mix(in srgb, var(--color-text) 52%, transparent);
    --glisten-light: color-mix(in srgb, var(--color-text) 96%, transparent);
    background: linear-gradient(
        100deg,
        var(--glisten-rest) 44%,
        var(--glisten-light) 50%,
        var(--glisten-rest) 56%
      )
      100% 0 / 300% 100% no-repeat;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }

  .stars-canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  .container {
    display: grid;
    grid-template-columns: 1.2fr 0.8fr;
    gap: clamp(3rem, 7vw, 7rem);
    align-items: center;
    flex: 1;
    width: min(1120px, 88%);
    margin: 0 auto;
    padding: clamp(2rem, 5vh, 4rem) 0;
    box-sizing: border-box;
  }

  /* The foot of the hero's first screen: the lanes stand side by side on one
     horizon, a hairline that fades to nothing at both ends. Each is a seed
     head grown from that line, with its name beneath. */
  .lanes {
    --lane-tracking: 0.26em;
    --seed-head-size: 2.4rem;
    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--lane-count), 1fr);
    width: min(1120px, 88%);
    margin: 0 auto clamp(2.5rem, 7vh, 4.5rem);
  }

  .lanes::before {
    --horizon: color-mix(in srgb, var(--color-text) 28%, transparent);
    content: '';
    position: absolute;
    inset: auto 0 0;
    height: 1px;
    background: linear-gradient(to right, transparent, var(--horizon) 20%, var(--horizon) 80%, transparent);
  }

  /* Engraved capitals under the seed head; the chosen lane is lit, the other
     waits, dim. The gap between head and name is the head's minor golden
     part (1 / φ²). */
  .lane {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-self: center;
    gap: calc(var(--seed-head-size) * 0.382);
    margin: 0.25rem 0 0.7rem;
    padding: 0.5rem 0.9rem;
    color: color-mix(in srgb, var(--color-text) 58%, transparent);
    font-family: var(--font-title);
    font-size: clamp(0.82rem, 1.05vw, 0.95rem);
    font-weight: 500;
    letter-spacing: var(--lane-tracking);
    line-height: 1.5;
    text-align: center;
    text-decoration: none;
    text-transform: uppercase;
    text-wrap: balance;
    transition: color 0.4s ease;
  }

  .lane:hover,
  .lane:focus-visible {
    color: var(--color-text);
  }

  .lane[aria-current] {
    color: var(--lane-accent-text);
  }

  /* Each line's last letter-space would push the name off centre. */
  .lane-label {
    margin-right: calc(-1 * var(--lane-tracking));
  }

  /* The seed head: every seed is always there; only its light changes. A
     waiting head shows its inner seeds, a hovered one a few more, and the
     chosen one all of them. */
  .seed-head {
    flex: none;
    width: var(--seed-head-size);
    height: var(--seed-head-size);
    overflow: visible;
  }

  .seed {
    fill: var(--color-text);
    opacity: 0;
    transition: opacity 0.4s ease, fill 0.4s ease;
  }

  .seed[data-ring='inner'] {
    opacity: 0.38;
  }

  .lane:hover .seed[data-ring='mid'],
  .lane:focus-visible .seed[data-ring='mid'] {
    opacity: 0.38;
  }

  .lane:hover .seed[data-ring='inner'],
  .lane:focus-visible .seed[data-ring='inner'] {
    opacity: 0.62;
  }

  .lane[aria-current] .seed {
    fill: var(--lane-accent);
    opacity: 1;
  }

  /* The ring holds the seed head and its name, clear of the horizon. */
  .lane:focus-visible {
    outline: 1px solid currentColor;
    border-radius: 0.25rem;
  }

  /* The lit stretch of the horizon: one mark, lying under the chosen lane,
     with a low glow rising off it. It travels when the choice changes. */
  .lane-mark {
    position: absolute;
    bottom: 0;
    left: 0;
    width: calc(100% / var(--lane-count));
    height: 1px;
    transform: translateX(calc(var(--lane-chosen) * 100%));
    pointer-events: none;
  }

  .lane-mark::before,
  .lane-mark::after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 19.1%;
    width: 61.8%;
  }

  .lane-mark::before {
    height: 1px;
    background: linear-gradient(
      to right,
      transparent,
      var(--lane-accent) 30%,
      var(--lane-accent) 70%,
      transparent
    );
  }

  .lane-mark::after {
    height: 1.1rem;
    background: radial-gradient(
      ellipse 50% 100% at 50% 100%,
      color-mix(in srgb, var(--lane-accent) 22%, transparent),
      transparent
    );
  }

  .music-arrow {
    flex: none;
    width: 4rem;
    height: 3rem;
    margin-top: 0.9em;
    fill: none;
    stroke: var(--color-gold-light);
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @media (prefers-reduced-motion: no-preference) {
    /* The head turns only while it is in bloom, slowly enough that the
       arms seem to flow; a waiting head rests at whatever angle it reached. */
    .seed-head {
      animation: seed-head-turn 89s linear infinite;
      animation-play-state: paused;
    }

    .lane[aria-current] .seed-head {
      animation-play-state: running;
    }

    /* A lane that becomes chosen lights from the centre outward. */
    .lane[aria-current] .seed {
      transition-delay: calc(var(--seed) * 13ms);
    }

    .music-arrow {
      animation: music-arrow-reach 2s ease-in-out infinite;
    }

    .lane-mark {
      transition: transform 0.7s cubic-bezier(0.65, 0, 0.35, 1);
    }

    .music-invite > span {
      animation: glisten 7s ease-in-out infinite;
    }
  }

  @keyframes glisten {
    from {
      background-position: 100% 0;
    }
    /* The band crosses in the first third of the cycle, then the words rest. */
    35%,
    to {
      background-position: 0 0;
    }
  }

  @keyframes music-arrow-reach {
    0%,
    100% {
      transform: translate(0, 0);
    }
    50% {
      transform: translate(0.3rem, 0.3rem);
    }
  }

  @keyframes seed-head-turn {
    to {
      transform: rotate(360deg);
    }
  }

  .subline {
    margin: 1.5rem 0 0;
    font-family: var(--font-title, 'Cormorant Garamond', Georgia, serif);
    font-size: clamp(1.3rem, 1.8vw, 1.6rem);
    line-height: 1.4;
  }

  .intro {
    max-width: 29rem;
    margin: 1.25rem 0 0;
    color: color-mix(in srgb, var(--color-text) 85%, transparent);
    font-size: 1rem;
    line-height: 1.75;
  }

  /* The photograph is the ground of the first screen, not a picture set on
     it: it fills the screen's right two thirds behind the words and lanes. */
  .text-col,
  .lanes {
    position: relative;
    z-index: 1;
  }

  .photo-col {
    position: absolute;
    inset: 0 0 0 30%;
    z-index: 0;
    margin: 0;
  }

  .portrait {
    position: relative;
    height: 100%;
    -webkit-mask-image: ${photoFade};
    -webkit-mask-composite: source-in;
    mask-image: ${photoFade};
    mask-composite: intersect;
  }

  /* Daylight, graded down toward the night around it. */
  .photo {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    /* The photograph is taller than the screen; this keeps the head clear of the top fade. */
    object-position: 50% 48%;
    filter: saturate(0.75) brightness(0.8);
  }

  /* On a phone the photograph is the whole first screen, edge to edge, and
     the words and the lanes are set on it. */
  @media (max-width: 768px) {
    .container {
      grid-template-columns: 1fr;
      align-items: start;
      width: min(32rem, 86%);
      /* The words start clear of the floating nav. */
      padding: calc(var(--rp-nav-height, 4rem) + 1.5rem) 0 1.5rem;
    }

    /* It starts a little down the screen, so the head stands below the words. */
    .photo-col {
      top: calc(14% + 15px);
      left: 0;
    }

    .portrait {
      -webkit-mask-image: none;
      mask-image: none;
    }

    /* With no fade at its edges, the night is laid over it instead: down
       over the sky for the words, and up over the ground for the lanes and
       to meet the screen below. */
    .portrait::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to bottom,
        ${skyEdge} 0%,
        ${nightOverPhoto(70)} 24%,
        transparent 52%,
        transparent 66%,
        ${nightOverPhoto(80)} 86%,
        ${skyEdge} 100%
      );
      pointer-events: none;
    }

    .photo {
      /* The figure stands at the photograph's right; keep that side. */
      object-position: 100% 50%;
      filter: saturate(0.75) brightness(0.78);
    }

    /* The two stay side by side on the horizon, each name on two lines under
       its seed head, and the horizon lies clear of the floating music button. */
    .lanes {
      --lane-tracking: 0.2em;
      --seed-head-size: 2rem;
      margin-bottom: 6rem;
    }

    .lane {
      margin-bottom: 0.5rem;
      padding: 0.5rem 0.4rem 0.4rem;
      font-size: 0.8rem;
    }

    /* Over the photograph the waiting lane needs a little more light. */
    .lane:not([aria-current], :hover, :focus-visible) {
      color: color-mix(in srgb, var(--color-text) 70%, transparent);
    }

    /* Over the photograph a waiting head needs more light too. */
    .seed[data-ring='inner'] {
      opacity: 0.55;
    }
  }
`;
