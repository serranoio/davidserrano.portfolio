import * as THREE from 'three';

// The mark that follows a link in the rose's words: a small north-east arrow,
// raised like a superscript, the way print marks an outside reference. Drawn
// as three thin strokes in a unit box so it scales with the words' font size.

// All in ems of the words' font size.
export const LINK_MARK = {
  // Side of the arrow's box.
  size: 0.33,
  // Stroke weight, close to the light face's own stems.
  stroke: 0.036,
  // Where the box's centre sits between the line's bottom (0) and top (1).
  raise: 0.62,
  // How far the arrow leaves along its own direction while its link is under
  // the pointer, and how quickly it gets there.
  // On a phone the words are small and no pointer hovers to confirm a link,
  // so the mark is drawn larger there.
  narrowScale: 1.3,
  hoverDrift: 0.07,
  hoverSeconds: 0.16,
};

// The character that holds the mark's place in the line, so the words after
// it make room and a line never breaks between a link and its mark.
export const LINK_MARK_PLACE = ' ';

// One stroke from a to b as a quad, its ends squared off half a stroke past
// each point so strokes that meet close their corner.
function stroke(a: THREE.Vector2, b: THREE.Vector2, weight: number): number[] {
  const along = b.clone().sub(a).normalize().multiplyScalar(weight / 2);
  const across = new THREE.Vector2(-along.y, along.x);
  const p0 = a.clone().sub(along);
  const p1 = b.clone().add(along);
  const corners = [
    p0.clone().add(across),
    p0.clone().sub(across),
    p1.clone().sub(across),
    p1.clone().add(across),
  ];
  return [0, 1, 2, 0, 2, 3].flatMap((corner) => [corners[corner].x, corners[corner].y, 0]);
}

let geometry: THREE.BufferGeometry | null = null;

// The arrow in a box one unit on a side, centred on the origin.
function arrowGeometry(): THREE.BufferGeometry {
  if (geometry) return geometry;
  const weight = LINK_MARK.stroke / LINK_MARK.size;
  const reach = 0.5 - weight / 2;
  const tip = new THREE.Vector2(reach, reach);
  const positions = [
    ...stroke(new THREE.Vector2(-reach, -reach), tip, weight),
    ...stroke(new THREE.Vector2(-0.12, reach), tip, weight),
    ...stroke(new THREE.Vector2(reach, -0.12), tip, weight),
  ];
  geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

export class LinkMark {
  readonly mesh: THREE.Mesh;
  private readonly material: THREE.MeshBasicMaterial;
  private readonly rest = new THREE.Vector2();
  private fontSize = 1;
  // 0 at rest, 1 with its link under the pointer.
  private hover = 0;

  constructor(color: string) {
    this.material = new THREE.MeshBasicMaterial({
      // Troika draws a colour range's value as given, without taking it to
      // linear first; the same here, so the mark matches its words.
      color: new THREE.Color(color).convertLinearToSRGB(),
      transparent: true,
      toneMapped: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(arrowGeometry(), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  // Sets the mark in its place: `rect` is the box of its place-holding
  // character in the paragraph's local space, or undefined when it has none.
  place(
    rect: { left: number; right: number; top: number; bottom: number } | undefined,
    fontSize: number,
    scale = 1
  ) {
    this.mesh.visible = !!rect;
    if (!rect) return;
    this.fontSize = fontSize;
    // A larger mark grows up and to the right from the same lower-left
    // corner, away from the word it follows.
    const grown = (fontSize * LINK_MARK.size * (scale - 1)) / 2;
    this.rest.set(
      (rect.left + rect.right) / 2 + grown,
      rect.bottom + (rect.top - rect.bottom) * LINK_MARK.raise + grown
    );
    this.mesh.scale.setScalar(fontSize * LINK_MARK.size * scale);
    this.settle();
  }

  // `restOpacity` is the words' opacity; under the pointer the mark comes up
  // to `fullOpacity` and leaves a little along its own direction. With
  // `still` it only brightens, at once.
  update(hovered: boolean, deltaSeconds: number, restOpacity: number, fullOpacity: number, still: boolean) {
    const target = hovered ? 1 : 0;
    const step = still ? 1 : Math.min(1, deltaSeconds / LINK_MARK.hoverSeconds);
    this.hover += (target - this.hover) * step;
    this.material.opacity = restOpacity + (fullOpacity - restOpacity) * this.hover;
    this.settle(still);
  }

  private settle(still = false) {
    const drift = still ? 0 : this.hover * LINK_MARK.hoverDrift * this.fontSize * Math.SQRT1_2;
    this.mesh.position.set(this.rest.x + drift, this.rest.y + drift, 0);
  }

  dispose() {
    this.material.dispose();
    this.mesh.removeFromParent();
  }
}
