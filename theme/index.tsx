import './index.css';
// Import to register the custom elements (side-effect imports).
import './components/welcome-section';
import './components/golden-rose';
import './components/life-mission-scene';
// import './components/case-studies-section'; // Hidden until real case studies exist
import './components/writing-section';
import './components/music-player';
import { createElement, useEffect, useRef, useState } from 'react';
import { useHead } from '@rspress/core/runtime';
import {
  DEFAULT_HOME_LANE,
  HOME_LANES,
  LANE_SELECT_EVENT,
  homeLane,
  type HomeLaneId,
  type LaneSelectEvent,
} from './components/home-lanes';
import { sectionOfPoemHash } from './components/petal-sections';
import { ROSE_MODEL_URL } from './components/rose-model';
import { Layout as OriginalLayout, type LayoutProps } from '@rspress/core/theme-original';
import { useSocialPreviewHead } from './social-preview-head';
import { VersionHistoryBanner, VersionHistoryPanel } from './components/version-history';

// Music player lives at the body level so it survives rspress page nav and
// keeps playing across routes. Mount exactly one instance.
if (typeof document !== 'undefined') {
  const mountMusicPlayer = () => {
    if (!document.querySelector('music-player')) {
      document.body.appendChild(document.createElement('music-player'));
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountMusicPlayer);
  } else {
    mountMusicPlayer();
  }
}

// Re-export everything from the original theme
export * from '@rspress/core/theme-original';

// Every page's head gets its link preview tags (social-preview.ts).
// Published blog posts get their git version history (doc-history.ts).
export function Layout(props: LayoutProps) {
  useSocialPreviewHead();
  return createElement(OriginalLayout, {
    beforeDocContent: createElement(VersionHistoryBanner),
    afterOutline: createElement(VersionHistoryPanel),
    ...props,
  });
}

// The lane a link's hash belongs to: a scene's own hash, or a poem's
// (`#<slug>`), which lands on the rose; the rose then opens it.
function laneOfHash(hash: string): HomeLaneId | null {
  const lane = HOME_LANES.find(({ sceneId }) => hash === `#${sceneId}`);
  if (lane) return lane.id;
  return sectionOfPoemHash(hash) ? 'poetry' : null;
}

// Home page composes top-level sections vertically. Each section is its
// own Lit element so they can own their own DOM, lifecycle, and styles
// without leaking into siblings. The explicit wrapper guarantees rspress's
// home container can't squash the rose's native scroll distance.
//
// Under the hero sits one of two scenes, chosen by the hero's lanes: the
// rose and its poems, or the life mission. The rose stays mounted while
// hidden so its model is never loaded twice; the life mission's scene is
// built the first time it is chosen.
export function HomeLayout() {
  // The rose's model starts downloading with the page, not after its script
  // has run. `crossorigin` makes it the same request the loader's fetch makes.
  useHead({ link: [{ rel: 'preload', as: 'fetch', href: ROSE_MODEL_URL, crossorigin: 'anonymous' }] });
  const [lane, setLane] = useState<HomeLaneId>(DEFAULT_HOME_LANE);
  const [missionBuilt, setMissionBuilt] = useState(false);
  // How the next arrival at a scene travels; null when nothing asked to go.
  const arrival = useRef<ScrollBehavior | null>(null);
  const [arrivals, setArrivals] = useState(0);
  const welcome = useRef<HTMLElement>(null);

  // Shows a lane's scene under the hero, without moving the page.
  const show = (next: HomeLaneId) => {
    setLane(next);
    if (next === 'mission') setMissionBuilt(true);
  };

  // Shows it and scrolls to it.
  const goTo = (next: HomeLaneId, behavior: ScrollBehavior) => {
    arrival.current = behavior;
    show(next);
    setArrivals((count) => count + 1);
  };

  useEffect(() => {
    // A link straight to a scene or a poem arrives there, on load and after.
    const followHash = () => {
      const linked = laneOfHash(window.location.hash);
      if (linked) goTo(linked, 'instant');
    };
    const chooseLane = (event: Event) => {
      const chosen = (event as LaneSelectEvent).detail.lane;
      // Choosing a lane in the hero swaps the scene below and leaves the
      // visitor where they are; they scroll down when they are ready.
      window.history.replaceState(null, '', `#${homeLane(chosen).sceneId}`);
      show(chosen);
    };
    followHash();
    const hero = welcome.current;
    window.addEventListener('hashchange', followHash);
    hero?.addEventListener(LANE_SELECT_EVENT, chooseLane);
    return () => {
      window.removeEventListener('hashchange', followHash);
      hero?.removeEventListener(LANE_SELECT_EVENT, chooseLane);
    };
  }, []);

  useEffect(() => {
    const behavior = arrival.current;
    if (!behavior) return;
    arrival.current = null;
    let cancelled = false;
    let frame = 0;
    const scene = document.getElementById(homeLane(lane).sceneId) as (HTMLElement & { updateComplete?: Promise<unknown> }) | null;
    // Cross-page hash navigation runs before Lit and fonts establish the hero's
    // height. Arrive after layout and the router's scroll reset.
    void Promise.all([document.querySelector('welcome-section')?.updateComplete, scene?.updateComplete, document.fonts.ready]).then(() => {
      if (cancelled) return;
      frame = requestAnimationFrame(() => {
        scene?.scrollIntoView({ block: 'start', behavior });
        scene?.setAttribute('tabindex', '-1');
        scene?.focus({ preventScroll: true });
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [arrivals]);

  return createElement(
    'div',
    {
      style: {
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        minHeight: '100dvh',
      },
    },
    createElement('welcome-section', { id: 'welcome', ref: welcome, lane }),
    missionBuilt && createElement('life-mission-scene', { id: homeLane('mission').sceneId, hidden: lane !== 'mission' }),
    createElement('golden-rose', { id: homeLane('poetry').sceneId, hidden: lane !== 'poetry' }),
    createElement('writing-section', { id: 'writing' })
  );
}

// TypeScript: declare custom elements for JSX
type CustomElement = React.DetailedHTMLProps<
  React.HTMLAttributes<HTMLElement>,
  HTMLElement
>;

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'welcome-section': CustomElement;
      'golden-rose': CustomElement;
      'life-mission-scene': CustomElement;
      'case-studies-section': CustomElement;
      'writing-section': CustomElement;
    }
  }
}
