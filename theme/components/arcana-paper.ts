import type { PointerEvent } from 'react';
import { prefersStillness } from './phoenix-sparks';
import './arcana-paper.css';

/** The light's position on each axis: the custom property, the pointer coordinate and the card's box edge and extent. */
const LIGHT_AXES = [
  ['--arcana-light-x', 'clientX', 'left', 'width'],
  ['--arcana-light-y', 'clientY', 'top', 'height'],
] as const;

/** How much of a card must be on screen before it is dealt. */
const DEALT_AT = 0.35;

let dealer: IntersectionObserver | undefined;

/** Deals each watched card once, the first time it comes into view. */
function watchForDeal(card: HTMLElement) {
  dealer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.arcanaDealt = '';
        dealer?.unobserve(entry.target);
      }
    },
    { threshold: DEALT_AT },
  );
  dealer.observe(card);
}

/**
 * Arcana's card paper for an element (styles: arcana-paper.css): spread onto a card beside the `arcana-paper` class.
 * The card is dealt when it first comes into view and its light turns to the pointer; a visitor who prefers stillness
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
