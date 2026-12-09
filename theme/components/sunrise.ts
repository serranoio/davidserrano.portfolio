import * as THREE from 'three';
import { breath } from './breath';
import { CITY_SKYLINE_GLSL } from './city-skyline';
import { NOISE_GLSL } from './glsl-noise';
import { STAR_CONFIG } from './shooting-stars-config';
import { SUNRISE } from './sunrise-config';

const VERTEX_SHADER = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = normalize( position );
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}
`;

// Above the horizon this layer adds light to the night behind it and lays
// thin cloud over it. Below, it is the water: opaque, the night's own dark
// with the dawn mirrored in it and broken by slow ripples. Opposite the sun
// stands the city (city-skyline.ts), mirrored in the same water.
const FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uSun;
uniform float uRadius;
uniform float uDawn;
uniform float uGlow;
uniform float uTime;
uniform vec3 uCrimson;
uniform vec3 uEmber;
uniform vec3 uGold;
uniform vec3 uCore;
uniform vec3 uSea;
uniform vec3 uCity;
varying vec3 vDirection;

${NOISE_GLSL}

float sunAngle( vec3 d ) {
  return acos( clamp( dot( d, uSun ), -1.0, 1.0 ) );
}

// How far round from the sun a direction lies: 1 toward it, 0 opposite.
float towardSun( vec3 d ) {
  return 0.5 + 0.5 * dot( normalize( d.xz ), normalize( uSun.xz ) );
}

// The light of the dawn sky in direction d (d.y >= 0): a band lying along the
// horizon, crimson far from the sun and ember toward it, and the sun's corona.
vec3 dawn( vec3 d ) {
  float angle = sunAngle( d );
  float low = exp( - max( d.y, 0.0 ) * mix( 18.0, 10.0, uDawn ) );
  float toward = pow( towardSun( d ), 10.0 );
  vec3 light = mix( uCrimson, uEmber, toward ) * low * ( 0.018 + 0.34 * toward ) * ( 0.35 + 0.65 * uDawn );
  light += uEmber * exp( - angle * 11.0 ) * ( 0.16 + 0.26 * uDawn );
  light += uGold * exp( - angle * 28.0 ) * ( 0.35 + 0.45 * uDawn );
  return light * uGlow;
}

// Opposite a sunrise the sky is not empty: a band of rose stands above the
// horizon, over the darker air the earth still shades.
vec3 antiDawn( vec3 d ) {
  float away = pow( 1.0 - towardSun( d ), 2.0 );
  float e = max( d.y, 0.0 );
  float band = exp( - pow( ( e - 0.11 ) / 0.07, 2.0 ) );
  vec3 rose = mix( uCrimson, uGold, 0.3 );
  return rose * band * away * ( 0.006 + 0.024 * uDawn ) * uGlow;
}

// The disc itself. Its edge is dimmer and redder than its heart, as the
// sun's is, and the air reddens the whole of it while it is low.
vec3 sun( vec3 d ) {
  float r = sunAngle( d ) / uRadius;
  float disc = 1.0 - smoothstep( 0.94, 1.0, r );
  float mu = sqrt( max( 1.0 - r * r, 0.0 ) );
  vec3 heart = mix( uGold, uCore, 0.3 + 0.7 * uDawn );
  vec3 limb = mix( uEmber, uGold, 0.25 + 0.5 * uDawn );
  float thinning = 0.72 + 0.28 * smoothstep( -0.02, 0.09, d.y );
  return mix( limb, heart, pow( mu, 0.7 ) ) * disc * thinning;
}

// Thin, high cloud drawn out along the horizon. It takes the sun from
// below: gold toward it, rose further round, the night's own colour beyond.
// Colour is already multiplied by cover (a).
vec4 cirrus( vec3 d ) {
  if ( d.y < 0.1 || d.y > 0.6 ) return vec4( 0.0 );
  vec3 p = vec3( d.x * 1.9, d.y * 52.0, d.z * 1.9 ) + vec3( uTime * 0.04, 0.0, 0.0 );
  float streak = noise( p ) * 0.55 + noise( p * vec3( 2.3, 1.9, 2.3 ) + 7.0 ) * 0.3 + noise( p * vec3( 5.1, 3.7, 5.1 ) + 13.0 ) * 0.15;
  float toward = towardSun( d );
  float band = smoothstep( 0.1, 0.17, d.y ) * ( 1.0 - smoothstep( 0.26, 0.5, d.y ) );
  float cover = smoothstep( 0.56, 0.82, streak ) * band * mix( 0.14, 0.34, toward * toward );
  vec3 lit = mix( uCrimson * 0.5, mix( uEmber, uGold, 0.6 ), pow( toward, 6.0 ) ) * ( 0.02 + 0.3 * pow( toward, 3.0 ) );
  lit += mix( uCrimson, uGold, 0.3 ) * 0.05 * pow( 1.0 - toward, 2.0 );
  vec3 colour = uSea * 1.4 + lit * ( 0.1 + 0.9 * uDawn ) * uGlow;
  return vec4( colour * cover, cover );
}

${CITY_SKYLINE_GLSL}

// All the light the sky sends from direction d (d.y >= 0), but for the sun.
vec3 skyLight( vec3 d ) {
  return dawn( d ) + antiDawn( d ) + cityGlow( d );
}

void main() {
  vec3 d = normalize( vDirection );
  // One pixel, in radians of the view.
  float pixel = fwidth( d.y );
  vec3 above = vec3( d.x, max( d.y, 0.0 ), d.z );
  // Far to near: the sky's light, the cloud, the city.
  vec4 sky = vec4( skyLight( above ) + sun( d ) * step( 0.0, d.y ), 0.0 );
  vec4 cloud = cirrus( above );
  sky = vec4( sky.rgb * ( 1.0 - cloud.a ) + cloud.rgb, cloud.a );
  vec4 skyline = city( above, pixel );
  sky = vec4( sky.rgb * ( 1.0 - skyline.a ) + skyline.rgb, sky.a * ( 1.0 - skyline.a ) + skyline.a );

  float depth = max( - d.y, 0.0 );
  // Ripples are drawn on the water plane, so they tighten toward the horizon.
  vec2 plane = d.xz / max( depth, 0.02 );
  float ripple = noise( vec3( plane.x * 0.5, plane.y * 2.6 + uTime, uTime * 0.7 ) ) - 0.5;
  ripple += 0.5 * ( noise( vec3( plane.x * 1.3, plane.y * 7.0 + uTime * 1.6, uTime ) ) - 0.5 );
  ripple += 0.22 * ( noise( vec3( plane.x * 3.1, plane.y * 19.0 + uTime * 2.3, uTime * 1.4 ) ) - 0.5 );
  // Far water is too fine to draw; it settles to a plain mirror at the horizon.
  ripple *= smoothstep( 0.0, 0.05, depth );
  // A ripple tilts the water mostly toward and away from the eye, so the
  // sun's image is drawn out into a path rather than a second disc.
  vec3 mirrored = normalize( vec3( d.x + ripple * 0.01, depth + ripple * 0.16 * ( 0.25 + depth ), d.z ) );
  mirrored.y = abs( mirrored.y );
  // The water gives back most of the light at a glancing angle, less below.
  float give = mix( 0.55, 0.15, smoothstep( 0.0, 0.5, depth ) );
  // The city stands between the water and the sky behind it; its image is
  // softer than itself.
  vec4 mirroredCity = city( mirrored, pixel * 5.0 );
  vec3 light = ( skyLight( mirrored ) + sun( mirrored ) * 0.7 ) * ( 1.0 - mirroredCity.a ) + mirroredCity.rgb * 0.6;
  // Where the sun's path lies, the small facets of the water flash it back.
  float facet = noise( vec3( plane.x * 9.0, plane.y * 46.0 + uTime * 3.0, uTime * 2.2 ) );
  float path = exp( - pow( sunAngle( vec3( d.x, 0.0, d.z ) ) / ( 0.05 + 0.5 * depth ), 2.0 ) ) * step( 0.0, uSun.y + uRadius );
  light += mix( uGold, uCore, 0.5 ) * smoothstep( 0.74, 0.95, facet ) * path * smoothstep( 0.004, 0.05, depth ) * ( 0.25 + 0.5 * uDawn ) * uGlow;
  vec3 water = uSea + light * give;

  float isWater = smoothstep( 0.0, 0.0025, - d.y );
  gl_FragColor = vec4( mix( sky.rgb, water, isWater ), max( isWater, sky.a ) );
  // The brightest light rolls off instead of clipping flat.
  gl_FragColor.rgb = 1.0 - exp( - gl_FragColor.rgb * 1.12 );
  #include <colorspace_fragment>
  // Break up 8-bit banding in the glow, as the night sky does.
  gl_FragColor.rgb += ( fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5 ) / 255.0;
}
`;

export interface SunriseColors {
  crimson: string;
  ember: string;
  gold: string;
  core: string;
  sea: string;
}

const mix = (range: readonly [number, number], t: number) => range[0] + (range[1] - range[0]) * t;

// The dawn over the night: drawn after the sky dome and the stars, on a
// sphere beyond both. The sun comes up toward -z; the city stands toward +z.
export class Sunrise {
  readonly mesh: THREE.Mesh;
  private readonly material: THREE.ShaderMaterial;
  private progress = 0;

  constructor(colors: SunriseColors) {
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uSun: { value: new THREE.Vector3(0, 0, -1) },
        uRadius: { value: SUNRISE.sunRadius },
        uDawn: { value: 0 },
        uGlow: { value: 1 },
        uTime: { value: 0 },
        uCrimson: { value: new THREE.Color(colors.crimson) },
        uEmber: { value: new THREE.Color(colors.ember) },
        uGold: { value: new THREE.Color(colors.gold) },
        uCore: { value: new THREE.Color(colors.core) },
        uSea: { value: new THREE.Color(colors.sea) },
        // The city unlit: the night's own dark, deepened so it stands out of the sky.
        uCity: { value: new THREE.Color(colors.sea).multiplyScalar(SUNRISE.cityShade) },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      transparent: true,
      // Premultiplied: adds light where alpha is 0, replaces where it is 1.
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(STAR_CONFIG.roseStarSphereRadius * 3, 48, 32),
      this.material
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.setProgress(0);
  }

  // 0 = the sun's upper limb at the horizon, 1 = risen.
  setProgress(progress: number) {
    this.progress = progress;
    const elevation = mix(SUNRISE.elevationRange, progress);
    (this.material.uniforms.uSun.value as THREE.Vector3).set(0, Math.sin(elevation), -Math.cos(elevation));
    this.material.uniforms.uDawn.value = progress;
  }

  get starOpacity(): number {
    return mix(SUNRISE.starOpacityRange, this.progress);
  }

  get skyTint(): number {
    return mix(SUNRISE.skyTintRange, this.progress);
  }

  update(nowSec: number) {
    this.material.uniforms.uTime.value = breath.still ? 0 : nowSec * SUNRISE.rippleSpeed;
    this.material.uniforms.uGlow.value = 1 - SUNRISE.breathDepth * (1 - breath.level());
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.mesh.parent?.remove(this.mesh);
  }
}
