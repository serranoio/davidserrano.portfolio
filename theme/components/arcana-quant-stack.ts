import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { prefersStillness } from './phoenix-sparks';

/** Space kept under a card taller than the screen once it pins by its bottom. */
const BOTTOM_GAP_PX = 16;

const _clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * A stack of sticky cards: each pins, and the next slides up over it. A card taller than the screen pins only once its
 * bottom is in view, so it is read in full before it is covered. While the stack is on screen, each scroll writes
 * `--arcana-card-top` (where the card pins), `--arcana-cover` (0 → 1, how far the next card has covered it) and
 * `--arcana-enter` (the cover it gives the card before) and `--arcana-buried` (the cover the card in front of it takes)
 * on each card; CSS turns these into the card receding and
 * arriving. `current` is the card in front.
 */
export function useCardStack(list: RefObject<HTMLOListElement | null>, probe: RefObject<HTMLElement | null>) {
  const [current, setCurrent] = useState(0);
  const tops = useRef<number[]>([]);

  const cards = () => [...(list.current?.children ?? [])] as HTMLElement[];

  const measure = useCallback(() => {
    const base = probe.current?.offsetHeight ?? 0;
    tops.current = cards().map((card) => {
      const top = Math.min(base, window.innerHeight - card.offsetHeight - BOTTOM_GAP_PX);
      card.style.setProperty('--arcana-card-top', `${top}px`);
      return top;
    });
  }, [list, probe]);

  const frame = useCallback(() => {
    const all = cards();
    const covers = all.map((_, i) => {
      const next = all[i + 1];
      const nextTop = tops.current[i + 1] ?? 0;
      const travel = Math.max(1, window.innerHeight - nextTop);
      return next ? _clamp(1 - (next.getBoundingClientRect().top - nextTop) / travel) : 0;
    });
    all.forEach((card, i) => {
      card.style.setProperty('--arcana-cover', covers[i]!.toFixed(4));
      card.style.setProperty('--arcana-enter', (i === 0 ? 1 : covers[i - 1]!).toFixed(4));
      card.style.setProperty('--arcana-buried', (covers[i + 1] ?? 0).toFixed(4));
    });
    setCurrent(covers.filter((cover) => cover >= 0.5).length);
  }, [list]);

  useEffect(() => {
    const element = list.current;
    if (!element) return;
    let raf = 0;
    let visible = false;
    const schedule = () => {
      if (visible && !raf) raf = requestAnimationFrame(() => {
        raf = 0;
        frame();
      });
    };
    const sizes = new ResizeObserver(() => {
      measure();
      frame();
    });
    sizes.observe(element);
    cards().forEach((card) => sizes.observe(card));
    const onResize = () => {
      measure();
      schedule();
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize);
    const watcher = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      schedule();
    });
    watcher.observe(element);
    return () => {
      watcher.disconnect();
      sizes.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(raf);
    };
  }, [list, measure, frame]);

  /** Scroll so card `index` is in front with its top just under the pinned bar; a tall card is then read downward. */
  const goTo = useCallback((index: number) => {
    const all = cards();
    const card = all[index];
    if (!card || !list.current) return;
    const listTop = list.current.getBoundingClientRect().top + window.scrollY;
    const margin = (c: HTMLElement) => parseFloat(getComputedStyle(c).marginTop) || 0;
    const natural = listTop + all.slice(0, index).reduce((sum, c) => sum + margin(c) + c.offsetHeight, 0) + margin(card);
    const base = probe.current?.offsetHeight ?? 0;
    window.scrollTo({ top: natural - base, behavior: prefersStillness() ? 'auto' : 'smooth' });
    card.focus({ preventScroll: true });
  }, [list, probe]);

  return { current, goTo };
}
