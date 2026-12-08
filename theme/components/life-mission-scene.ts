import { LitElement, html, type PropertyValues } from 'lit';
import { query, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import * as THREE from 'three';
import styles from './life-mission-scene.styles';
import { breath } from './breath';
import { COLOR_TOKEN, readColorToken } from '../design-tokens';
import { LIFE_MISSION_TITLE } from './home-lanes';
import { MeteorField } from './meteor-field';
import { RENDER } from './rose-look';
import { SKY } from './shooting-stars-config';
import { SkyDome } from './sky-dome';
import { Sunrise } from './sunrise';
import { SUNRISE } from './sunrise-config';

// How much of the scene must be on screen before its title appears.
const ARRIVAL_THRESHOLD = 0.5;

// The life mission's opening: a sunrise over water under the rose's night,
// and the mission's title. Scrolling through the section brings the sun up.
export class LifeMissionSceneElement extends LitElement {
  static styles = [styles];

  @query('canvas') private accessor _canvas: HTMLCanvasElement | null = null;
  @query('.scene-viewport') private accessor _viewport: HTMLElement | null = null;
  // The title appears once, the first time the scene is arrived at.
  @state() private accessor arrived = false;

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private skyDome: SkyDome | null = null;
  private meteorField: MeteorField | null = null;
  private sunrise: Sunrise | null = null;
  private readonly skyTint = new THREE.Color();
  private dawnTint = new THREE.Color();

  private viewportObserver: ResizeObserver | null = null;
  private visibilityObserver: IntersectionObserver | null = null;
  private arrivalObserver: IntersectionObserver | null = null;
  private onScreen = false;
  private frameId = 0;
  private prevFrameSec = 0;

  firstUpdated(changed: PropertyValues) {
    super.firstUpdated(changed);
    if (!this._canvas || !this._viewport) return;
    this.buildScene(this._canvas);

    this.viewportObserver = new ResizeObserver(this.handleResize);
    this.viewportObserver.observe(this._viewport);
    this.visibilityObserver = new IntersectionObserver(
      ([entry]) => (this.onScreen = entry.isIntersecting),
      { rootMargin: RENDER.visibilityMargin }
    );
    this.visibilityObserver.observe(this);
    this.arrivalObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        this.arrived = true;
        this.arrivalObserver?.disconnect();
        this.arrivalObserver = null;
      },
      { threshold: ARRIVAL_THRESHOLD }
    );
    this.arrivalObserver.observe(this._viewport);
    this.frame();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    cancelAnimationFrame(this.frameId);
    this.viewportObserver?.disconnect();
    this.viewportObserver = null;
    this.visibilityObserver?.disconnect();
    this.visibilityObserver = null;
    this.arrivalObserver?.disconnect();
    this.arrivalObserver = null;
    this.sunrise?.dispose();
    this.sunrise = null;
    this.meteorField?.dispose();
    this.meteorField = null;
    this.skyDome?.dispose();
    this.skyDome = null;
    this.renderer?.dispose();
    this.renderer = null;
    this.scene = null;
    this.camera = null;
  }

  private buildScene(canvas: HTMLCanvasElement) {
    const color = (token: Parameters<typeof readColorToken>[1]) => readColorToken(this, token);

    this.scene = new THREE.Scene();
    // Fallback only: the sky dome paints over it every frame.
    this.scene.background = new THREE.Color(color(COLOR_TOKEN.bg));
    // At the horizon's height, looking straight at where the sun comes up.
    this.camera = new THREE.PerspectiveCamera(SUNRISE.fov, 1, 0.1, 1000);
    this.camera.lookAt(0, 0, -1);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, RENDER.maxPixelRatio));

    this.skyDome = new SkyDome();
    this.meteorField = new MeteorField();
    this.meteorField.setPixelRatio(this.renderer.getPixelRatio());
    this.dawnTint = new THREE.Color(color(COLOR_TOKEN.emberPrimary));
    this.sunrise = new Sunrise({
      crimson: color(COLOR_TOKEN.crimsonLight),
      ember: color(COLOR_TOKEN.emberPrimary),
      gold: color(COLOR_TOKEN.goldLight),
      core: color(COLOR_TOKEN.emberSoft),
      sea: SKY.horizon,
    });
    this.scene.add(this.skyDome.mesh, this.meteorField.group, this.sunrise.mesh);
    this.handleResize();
  }

  private handleResize = () => {
    if (!this.camera || !this.renderer || !this._viewport) return;
    const { clientWidth: width, clientHeight: height } = this._viewport;
    if (!width || !height) return;
    this.camera.aspect = width / height;
    // Shift the frame down so the horizon sits at the golden section instead
    // of the middle, without tilting the camera off it.
    this.camera.setViewOffset(width, height, 0, -height * (SUNRISE.horizonAt - 0.5), width, height);
    this.renderer.setSize(width, height, false);
  };

  // How far the section has been scrolled through, 0-1. CSS owns the pinning,
  // so the same document position always shows the same sun.
  private scrollProgress(): number {
    if (!this._viewport) return 0;
    const rect = this.getBoundingClientRect();
    const distance = rect.height - this._viewport.clientHeight;
    return distance > 0 ? THREE.MathUtils.clamp(-rect.top / distance, 0, 1) : 0;
  }

  private frame = () => {
    this.frameId = requestAnimationFrame(this.frame);
    if (!this.onScreen || !this.renderer || !this.scene || !this.camera) {
      // Restart time-based motion from a fresh frame when it returns.
      this.prevFrameSec = 0;
      return;
    }
    const nowSec = breath.now();
    const dt = this.prevFrameSec ? nowSec - this.prevFrameSec : 0;
    this.prevFrameSec = nowSec;

    this.sunrise?.setProgress(this.scrollProgress());
    this.sunrise?.update(nowSec);
    this.meteorField?.setOpacity(this.sunrise?.starOpacity ?? 1);
    this.meteorField?.update(nowSec, dt);
    this.skyDome?.setGrade(1, this.skyTint.copy(this.dawnTint).multiplyScalar(this.sunrise?.skyTint ?? 0));
    this.skyDome?.update(nowSec);
    this.renderer.render(this.scene, this.camera);
  };

  render() {
    return html`
      <div class=${classMap({ 'scene-viewport': true, arrived: this.arrived })}>
        <canvas aria-hidden="true" data-testid="life-mission-canvas"></canvas>
        <h2 class="title" data-testid="life-mission-title">${LIFE_MISSION_TITLE}</h2>
      </div>
    `;
  }
}

customElements.define('life-mission-scene', LifeMissionSceneElement);

declare global {
  interface HTMLElementTagNameMap {
    'life-mission-scene': LifeMissionSceneElement;
  }
}
