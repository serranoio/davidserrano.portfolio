// The home page offers two things to read, side by side at the foot of the
// hero. The chosen lane decides which scene sits below it.
export type HomeLaneId = 'mission' | 'poetry';

export interface HomeLane {
  id: HomeLaneId;
  label: string;
  /** The id of the scene element this lane shows; also its link's hash. */
  sceneId: string;
}

// Left to right, as they are set on the page.
export const HOME_LANES: readonly HomeLane[] = [
  { id: 'mission', label: 'Read my life mission', sceneId: 'life-mission' },
  { id: 'poetry', label: 'Read my coding poetry', sceneId: 'rose' },
];

export const DEFAULT_HOME_LANE: HomeLaneId = 'poetry';

export const LANE_SELECT_EVENT = 'lane-select';
export type LaneSelectEvent = CustomEvent<{ lane: HomeLaneId }>;

export function homeLane(id: HomeLaneId): HomeLane {
  return HOME_LANES.find((lane) => lane.id === id)!;
}

export const LIFE_MISSION_TITLE = 'Waking up to Bask in the Beauty of Life';
