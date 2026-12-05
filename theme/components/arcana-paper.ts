import type { PointerEvent } from 'react';
import { prefersStillness } from './phoenix-sparks';
import './arcana-paper.css';

/** The light's position on each axis: the custom property, the pointer coordinate and the card's box edge and extent. */
const LIGHT_AXES = [
  ['--arcana-light-x', 'clientX', 'left', 'width'],
  ['--arcana-light-y', 'clientY', 'top', 'height'],
] as const;

/** A card counts as fully on screen at this share of itself, or when it fills this share of the screen (a card taller than it). */
const WHOLE = 0.99;
const FILLS_SCREEN = 0.9;
const WHOLE_STEPS = [0.5, 0.6, 0.7, 0.8, 0.9, WHOLE];
/** The band across the middle of the screen a card must reach: the screen less this much off its top and its bottom. */
const CENTRE_BAND = '-40% 0px -40% 0px';

type Watch = { whole: boolean; centred: boolean };
const watched = new WeakMap<Element, Watch>();
let wholeWatcher: IntersectionObserver | undefined;
let centreWatcher: IntersectionObserver | undefined;

/** Deals a card once it is both fully on screen and at the screen's centre, then stops watching it. */
function settle(card: Element) {
  const watch = watched.get(card);
  if (!watch?.whole || !watch.centred) return;
  (card as HTMLElement).dataset.arcanaDealt = '';
  watched.delete(card);
  wholeWatcher?.unobserve(card);
  centreWatcher?.unobserve(card);
}

function watcher(read: (entry: IntersectionObserverEntry, watch: Watch) => void, options: IntersectionObserverInit) {
  return new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const watch = watched.get(entry.target);
      if (!watch) continue;
      read(entry, watch);
      settle(entry.target);
    }
  }, options);
}

/** Deals each watched card once: the first time it is fully visible in the centre of the screen. */
function watchForDeal(card: HTMLElement) {
  if (watched.has(card) || 'arcanaDealt' in card.dataset) return;
  wholeWatcher ??= watcher(
    (entry, watch) => {
      const screen = entry.rootBounds?.height ?? window.innerHeight;
      watch.whole = entry.intersectionRatio >= WHOLE || entry.intersectionRect.height >= screen * FILLS_SCREEN;
    },
    { threshold: WHOLE_STEPS },
  );
  centreWatcher ??= watcher((entry, watch) => { watch.centred = entry.isIntersecting; }, { rootMargin: CENTRE_BAND });
  watched.set(card, { whole: false, centred: false });
  wholeWatcher.observe(card);
  centreWatcher.observe(card);
}

/**
 * Arcana's card paper for an element (styles: arcana-paper.css): spread onto a card beside the `arcana-paper` class.
 * The card is dealt when it is first fully visible in the centre of the screen and its light turns to the pointer; a visitor who prefers stillness
 * gets the still paper.
 */
export const arcanaPaper = {
  ref(card: HTMLElement | null) {
    if (card && !prefersStillness()) watchForDeal(card);
  },
  onPointerMove(event: PointerEvent<HTMLElement>) {
    if (prefersStillness()) return;
    const card = event.currentTarget;
    const box = card.getBoundingClientRect();
    for (const [property, pointer, start, extent] of LIGHT_AXES)
      card.style.setProperty(property, `${(1 - (event[pointer] - box[start]) / box[extent]) * 100}%`);
  },
  onPointerLeave(event: PointerEvent<HTMLElement>) {
    for (const [property] of LIGHT_AXES) event.currentTarget.style.removeProperty(property);
  },
};
