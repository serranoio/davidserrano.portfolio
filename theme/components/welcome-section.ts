import { LitElement, html, nothing, svg, type PropertyValues } from 'lit';
import { property, query } from 'lit/decorators.js';
import { styleMap } from 'lit/directives/style-map.js';
import styles from './welcome-section.styles';
import { ShootingStarsCanvas } from './shooting-stars-canvas';
import { announceMusicInvite } from './music-invite';
import { SEED_HEAD_VIEW_BOX, seedHead } from './seed-head';
import { DEFAULT_HOME_LANE, HOME_LANES, LANE_SELECT_EVENT, type HomeLane, type HomeLaneId } from './home-lanes';

// Both lanes carry the same seed head; only its light differs.
const SEEDS = seedHead();

export class WelcomeSectionElement extends LitElement {
  static styles = [styles];

  // Which of the two lanes is chosen; the page owns the choice (theme/index.tsx).
  @property({ reflect: true }) accessor lane: HomeLaneId = DEFAULT_HOME_LANE;

  @query('.stars-canvas') private accessor _starsCanvas: HTMLCanvasElement | null = null;
  @query('.music-invite') private accessor _musicInvite: HTMLElement | null = null;

  private starsRenderer: ShootingStarsCanvas | null = null;
  // While the invitation to turn the music on is on screen, the music
  // button bounces (see music-invite.ts).
  private inviteObserver: IntersectionObserver | null = null;

  firstUpdated(_changed: PropertyValues) {
    super.firstUpdated(_changed);
    // The star field holds still on its own when motion is reduced.
    if (this._starsCanvas) {
      this.starsRenderer = new ShootingStarsCanvas(this._starsCanvas);
      this.starsRenderer.start();
    }
    if (this._musicInvite) {
      this.inviteObserver = new IntersectionObserver(([entry]) => announceMusicInvite(entry.isIntersecting));
      this.inviteObserver.observe(this._musicInvite);
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.starsRenderer?.dispose();
    this.starsRenderer = null;
    this.inviteObserver?.disconnect();
    this.inviteObserver = null;
    announceMusicInvite(false);
  }

  // The page swaps the scene and scrolls to it; the link's own jump would
  // aim at a scene that is not shown yet.
  private chooseLane(event: Event, lane: HomeLaneId) {
    event.preventDefault();
    this.dispatchEvent(new CustomEvent(LANE_SELECT_EVENT, { detail: { lane }, bubbles: true, composed: true }));
  }

  // The lanes stand on one horizon; its lit stretch lies under the chosen one.
  private get horizon() {
    return {
      '--lane-count': String(HOME_LANES.length),
      '--lane-chosen': String(HOME_LANES.findIndex(({ id }) => id === this.lane)),
    };
  }

  private renderLane({ id, label, sceneId }: HomeLane) {
    return html`
      <a
        class="lane"
        href="#${sceneId}"
        aria-current=${this.lane === id ? 'true' : nothing}
        data-testid="welcome-${id}-cue"
        @click=${(event: Event) => this.chooseLane(event, id)}
      >
        <svg class="seed-head" viewBox=${SEED_HEAD_VIEW_BOX} aria-hidden="true">
          ${SEEDS.map(
            (seed) =>
              svg`<circle class="seed" data-ring=${seed.ring} style="--seed: ${seed.index}" cx=${seed.x} cy=${seed.y} r=${seed.radius} />`,
          )}
        </svg>
        <span class="lane-label">${label}</span>
      </a>
    `;
  }

  render() {
    return html`
      <canvas class="stars-canvas" data-testid="welcome-stars-canvas" aria-hidden="true"></canvas>
      <div class="first-screen">
      <div class="container">
        <div class="text-col">
          <p class="subline" data-testid="welcome-subline">
            Take a deep breath in, inhale,<br />
            exhale, let go.
          </p>
          <p class="intro">
            You're alive, it's beautiful, and it is enough to be content.
          </p>
          <p class="intro">Turn on the music and enjoy the experience with me.</p>
        </div>
        <figure class="photo-col">
          <div class="portrait">
            <img
              class="photo"
              src="/img/david-hero.jpg"
              alt="David looking toward the Golden Gate Bridge"
              data-testid="welcome-photo"
              loading="eager"
              decoding="async"
            />
          </div>
        </figure>
      </div>
      <nav class="lanes" aria-label="What to read" style=${styleMap(this.horizon)}>
        ${HOME_LANES.map((lane) => this.renderLane(lane))}
        <span class="lane-mark" aria-hidden="true"></span>
      </nav>
      </div>
      <p class="music-invite" data-testid="welcome-music-invite">
        <span>Pls turn on the music!</span>
        <svg class="music-arrow" viewBox="0 0 64 48" aria-hidden="true">
          <path d="M4 6c20-2 38 8 52 32" />
          <path d="M43 36.5 56 38l1.5-13" />
        </svg>
      </p>
    `;
  }
}

customElements.define('welcome-section', WelcomeSectionElement);

declare global {
  interface HTMLElementTagNameMap {
    'welcome-section': WelcomeSectionElement;
  }
}
