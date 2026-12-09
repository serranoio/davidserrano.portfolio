import * as THREE from 'three';
import lifeMission from '../../docs/sections/life-mission.txt?raw';
import { RoseText, type TextPlacements } from './rose-text';
import { SUNRISE } from './sunrise-config';

// The life mission, as written in docs/sections/life-mission.txt: its first
// paragraph is the title, the rest is drawn in the sunrise (the same markup
// as the rose's preface, see rose-text.ts).
const [title, ...paragraphs] = RoseText.parseParagraphs(lifeMission);
if (!title) throw new Error('[life-mission-text] docs/sections/life-mission.txt is empty');

export const LIFE_MISSION_TITLE = title;

// The title holds the first place in the stack; the scene sets it as a
// heading there, and the words follow one slot below.
const TITLE_SLOT = 'title';
export const LIFE_MISSION_SLOT_SPANS = { [TITLE_SLOT]: 1 };
export const LIFE_MISSION_BODY = [`[[${TITLE_SLOT}]]`, ...paragraphs].join('\n\n');

// The words stand one unit beyond this point, which is one unit ahead of the
// eye (rose-text places them past an anchor, away from the camera).
export const LIFE_MISSION_ANCHOR = new THREE.Vector3(0, 0, -1);

// Height of the screen, in world units, at `distance` from the eye.
export const viewHeightAt = (distance: number) =>
  2 * distance * Math.tan(THREE.MathUtils.degToRad(SUNRISE.fov) / 2);

// The focal line is the title's: the words come to rest where it stood, and
// the scroll ends with the last of them there.
const placementAt = (distance: number) => ({
  heightOffset: (SUNRISE.horizonAt - SUNRISE.titleAt) * viewHeightAt(distance),
  radialDistance: distance + LIFE_MISSION_ANCHOR.z,
  endLift: 0,
});

export const LIFE_MISSION_PLACEMENTS: TextPlacements = {
  wide: placementAt(SUNRISE.textDistance.wide),
  narrow: placementAt(SUNRISE.textDistance.narrow),
};
