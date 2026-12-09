import { css, unsafeCSS } from 'lit';
import { skyEdge } from './sky.styles';
import { SUNRISE } from './sunrise-config';

const titleTop = unsafeCSS(`${SUNRISE.titleAt * 100}%`);

export default css`
  :host {
    display: block;
    position: relative;
    width: 100%;
    /* Set by the scene from the length of the mission's text. */
    height: calc(100svh + var(--mission-scroll-distance, 100svh));
    /* Always night, as the rose is (theme/index.css). */
    background-color: ${skyEdge};
  }

  :host([hidden]) {
    display: none;
  }

  .scene-viewport {
    position: sticky;
    top: 0;
    width: 100%;
    height: 100svh;
    overflow: hidden;
  }

  canvas {
    display: block;
    width: 100%;
    height: 100%;
    /* The view can be turned by dragging. */
    cursor: grab;
  }

  canvas:active {
    cursor: grabbing;
  }

  /* No frame: the sky and the water dissolve into the sections above and
     below, as the rose's scene does. */
  .scene-viewport::before {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(
      to bottom,
      ${skyEdge} 0%,
      transparent 16%,
      transparent 84%,
      ${skyEdge} 100%
    );
  }

  .title {
    position: absolute;
    top: ${titleTop};
    left: 50%;
    width: min(18ch, 86%);
    margin: 0;
    /* The title heads the stack of words and rises with them. */
    transform: translate(-50%, calc(-50% - var(--title-lift, 0px)));
    color: var(--color-text);
    font-family: var(--font-title);
    font-size: clamp(2.2rem, 5vw, 4.25rem);
    font-weight: 400;
    letter-spacing: 0.01em;
    line-height: 1.1;
    text-align: center;
    text-wrap: balance;
    opacity: 0;
  }

  .arrived .title {
    opacity: 1;
  }

  @media (prefers-reduced-motion: no-preference) {
    .title {
      transition: opacity 2.4s ease 0.3s;
    }
  }
`;
