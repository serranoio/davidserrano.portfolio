import { LitElement, html, type PropertyValues } from 'lit';
import { query, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import styles from './life-mission-scene.styles';
import { breath } from './breath';
import { COLOR_TOKEN, readColorToken, whenColorTokensReady } from '../design-tokens';
import {
  LIFE_MISSION_ANCHOR,
  LIFE_MISSION_BODY,
  LIFE_MISSION_PLACEMENTS,
  LIFE_MISSION_SLOT_SPANS,
  LIFE_MISSION_TITLE,
  viewHeightAt,
} from './life-mission-text';
import { MeteorField } from './meteor-field';
import { CLICK_SLOP_PX, RENDER } from './rose-look';
import { RoseText, SCROLL_SVH_PER_SLOT } from './rose-text';
import { SKY } from './shooting-stars-config';
import { SkyDome } from './sky-dome';
import { Sunrise } from './sunrise';
import { SUNRISE } from './sunrise-config';

// How much of the scene must be on screen before its title appears.
const ARRIVAL_THRESHOLD = 0.5;

// The life mission: a sunrise over water under the rose's night, the
// mission's title, and its words (docs/sections/life-mission.txt). Scrolling
// through the section brings the sun up and the words past, one paragraph at
// a time. Dragging turns the view about the words, as the rose turns: behind
// the viewer stands San Francisco, lit by the same sunrise.
export class LifeMissionSceneElement extends LitElement {
  static styles = [styles];

  @query('canvas') private accessor _canvas: HTMLCanvasElement | null = null;
  @query('.scene-viewport') private accessor _viewport: HTMLElement | null = null;
  // The title appears once, the first time the scene is arrived at.
  @state() private accessor arrived = false;

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private controls: OrbitControls | null = null;
  private skyDome: SkyDome | null = null;
  private meteorField: MeteorField | null = null;
  private sunrise: Sunrise | null = null;
  private missionText: RoseText | null = null;
  private textOpacity = 0;
  private narrowQuery: MediaQueryList | null = null;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly pressAt = new THREE.Vector2();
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
    const canvas = this._canvas;
    whenColorTokensReady(this, () => {
      this.buildScene(canvas);
      this.frame();
    });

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
    this._canvas.addEventListener('pointerdown', this.handlePointerDown);
    this._canvas.addEventListener('pointermove', this.handlePointerMove);
    this._canvas.addEventListener('pointerleave', this.handlePointerLeave);
    this._canvas.addEventListener('click', this.handleClick);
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
    this.narrowQuery?.removeEventListener('change', this.applyLayout);
    this.narrowQuery = null;
    this.controls?.dispose();
    this.controls = null;
    this.missionText?.dispose();
    this.missionText = null;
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
    this.camera.lookAt(LIFE_MISSION_ANCHOR);
    this.buildControls(canvas);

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
    this.missionText = new RoseText(
      LIFE_MISSION_BODY,
      LIFE_MISSION_ANCHOR,
      color(COLOR_TOKEN.text),
      LIFE_MISSION_SLOT_SPANS,
      color(COLOR_TOKEN.crimsonLight),
      LIFE_MISSION_PLACEMENTS
    );
    this.missionText.setShade(SKY.horizon, SUNRISE.textShade.opacity, SUNRISE.textShade.blur);
    // Over the water, which is drawn last of the rest and is opaque.
    this.missionText.group.renderOrder = this.sunrise.mesh.renderOrder + 1;
    this.scene.add(this.skyDome.mesh, this.meteorField.group, this.sunrise.mesh, this.missionText.group);

    // Touch screens get the narrow setting of the words, as the rose's do.
    this.narrowQuery = window.matchMedia('(pointer: coarse)');
    this.narrowQuery.addEventListener('change', this.applyLayout);
    this.applyLayout();
    this.handleResize();
  }

  // The view turns about the words, level with the horizon: the eye keeps
  // its height and its distance, so the horizon stays where it is set.
  private buildControls(canvas: HTMLCanvasElement) {
    if (!this.camera) return;
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.copy(LIFE_MISSION_ANCHOR);
    this.controls.minPolarAngle = this.controls.maxPolarAngle = Math.PI / 2;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = SUNRISE.turnDamping;
    this.controls.enablePan = false;
    // Wheel and one finger belong to the page, as on the rose; two fingers turn.
    this.controls.enableZoom = false;
    this.controls.touches.ONE = null;
    this.controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
    canvas.style.touchAction = 'pan-y pinch-zoom';
  }

  private get narrow(): boolean {
    return this.narrowQuery?.matches ?? false;
  }

  // The section's scroll length follows the text: every paragraph in turn.
  private applyLayout = () => {
    this.missionText?.setMobileLayout(this.narrow);
    const slots = RoseText.scrollSlots(LIFE_MISSION_BODY, LIFE_MISSION_SLOT_SPANS, this.narrow, LIFE_MISSION_PLACEMENTS);
    this.style.setProperty('--mission-scroll-distance', `${slots * SCROLL_SVH_PER_SLOT}svh`);
  };

  // The link in the words under the pointer (its URL), or null.
  private linkUnder(event: MouseEvent): string | null {
    if (!this.camera || !this._canvas || !this.missionText) return null;
    const rect = this._canvas.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((event.clientY - rect.top) / rect.height) * 2
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.missionText.linkAt(this.raycaster);
  }

  // Where the press began, so a click can be told from the end of a drag.
  private handlePointerDown = (event: PointerEvent) => this.pressAt.set(event.clientX, event.clientY);

  private handlePointerMove = (event: PointerEvent) => {
    const link = this.linkUnder(event);
    this.missionText?.setHoveredLink(link);
    if (this._canvas) this._canvas.style.cursor = link ? 'pointer' : '';
  };

  private handlePointerLeave = () => this.missionText?.setHoveredLink(null);

  private handleClick = (event: MouseEvent) => {
    const moved = Math.hypot(event.clientX - this.pressAt.x, event.clientY - this.pressAt.y);
    const href = moved <= CLICK_SLOP_PX ? this.linkUnder(event) : null;
    if (href) window.open(href, '_blank', 'noopener,noreferrer');
  };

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

    this.controls?.update();
    // The sky, its stars and the dawn are too far to be walked around: they
    // stay centred on the eye as it moves about the words.
    for (const backdrop of [this.skyDome?.mesh, this.meteorField?.group, this.sunrise?.mesh]) {
      backdrop?.position.copy(this.camera.position);
    }

    const progress = this.scrollProgress();
    this.sunrise?.setProgress(progress);
    this.sunrise?.update(nowSec);
    if (this.missionText && this._viewport) {
      if (this.arrived) this.textOpacity = Math.min(1, this.textOpacity + dt / SUNRISE.textFadeSeconds);
      this.missionText.setScrollProgress(progress);
      this.missionText.update(this.camera, this.textOpacity);
      // The title is a heading on the page, set where the first slot of the
      // stack is; it rises exactly as far as the words behind it do.
      const distance = this.narrow ? SUNRISE.textDistance.narrow : SUNRISE.textDistance.wide;
      const lift = (this.missionText.getScrollOffset() * this._viewport.clientHeight) / viewHeightAt(distance);
      this._viewport.style.setProperty('--title-lift', `${lift}px`);
    }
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
