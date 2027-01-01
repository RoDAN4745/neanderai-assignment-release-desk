import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Sections that fade up as they scroll into view. */
export const revealSelector =
  '.greeting, .kpi, .card, .breadcrumb, .detail-header, .status-panel, .content-section, .activity, .composer';

/**
 * Fades sections up as they enter the viewport, in reading order. Animations inside a section
 * (bars, ticks, rings, rows) stay paused until it is revealed, so charts below the fold
 * play when you reach them instead of finishing off-screen.
 */
export function useScrollReveal(container: RefObject<HTMLElement | null>, selector: string, key: unknown) {
  useLayoutEffect(() => {
    const root = container.current;
    if (!root || prefersReducedMotion() || typeof IntersectionObserver !== 'function') return;

    const targets = [...root.querySelectorAll<HTMLElement>(selector)];
    const timers: number[] = [];
    targets.forEach((element) => {
      element.dataset.reveal = 'pending';
    });

    const observer = new IntersectionObserver(
      (entries) => {
        const entering = entries
          .filter((entry) => entry.isIntersecting)
          // Top to bottom, then left to right, with rows that start within 40px treated as one.
          .sort(
            (a, b) =>
              Math.round(a.boundingClientRect.top / 40) - Math.round(b.boundingClientRect.top / 40) ||
              a.boundingClientRect.left - b.boundingClientRect.left,
          );
        entering.forEach((entry, index) => {
          const element = entry.target as HTMLElement;
          const delay = Math.min(index, 6) * 70;
          element.style.setProperty('--reveal-delay', `${delay}ms`);
          element.dataset.reveal = 'in';
          observer.unobserve(element);
          // Later animations inside (a new filter, a new comment) shouldn't wait for the entrance delay.
          timers.push(window.setTimeout(() => element.style.removeProperty('--reveal-delay'), delay + 2400));
        });
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    targets.forEach((element) => observer.observe(element));

    return () => {
      observer.disconnect();
      timers.forEach((timer) => window.clearTimeout(timer));
      targets.forEach((element) => {
        delete element.dataset.reveal;
        element.style.removeProperty('--reveal-delay');
      });
    };
  }, [container, selector, key]);
}

// The last value each counter showed, so returning to the overview animates only what changed.
const lastShown = new Map<string, number>();

/**
 * A number that counts up when it scrolls into view, and from its previous value when it changes.
 * Screen readers get the final value only.
 */
export function CountUp({ id, value, suffix = '', delay = 150 }: { id: string; value: number; suffix?: string; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(lastShown.get(id) ?? 0);
  const [display, setDisplay] = useState(() => (prefersReducedMotion() ? value : from.current));

  useEffect(() => {
    const element = ref.current;
    const start = from.current;
    if (!element || start === value || prefersReducedMotion() || typeof IntersectionObserver !== 'function') {
      setDisplay(value);
      lastShown.set(id, value);
      from.current = value;
      return;
    }

    let frame = 0;
    let timer = 0;
    let started = false;
    const run = () => {
      started = true;
      const began = performance.now();
      const duration = 900;
      const tick = (now: number) => {
        const progress = Math.min(1, (now - began) / duration);
        const eased = 1 - (1 - progress) ** 3;
        setDisplay(Math.round(start + (value - start) * eased));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        // Wait for the section's own entrance, if it has one.
        const sectionDelay = parseFloat(getComputedStyle(element).getPropertyValue('--reveal-delay')) || 0;
        timer = window.setTimeout(run, sectionDelay + delay);
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    observer.observe(element);

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      if (started) {
        lastShown.set(id, value);
        from.current = value;
      }
    };
  }, [id, value, delay]);

  return (
    <span ref={ref} className="count-up">
      <span aria-hidden="true">
        {display}
        {suffix}
      </span>
      <span className="sr-only">
        {value}
        {suffix}
      </span>
    </span>
  );
}

/**
 * A highlight that slides to the selected option, as in the filter tabs and the sidebar.
 * Sets --thumb-x/y/w/h on the track and data-thumb once it's placed.
 */
export function useThumb<T extends HTMLElement>(selector: string) {
  const track = useRef<T>(null);

  useLayoutEffect(() => placeThumb(track.current, selector));

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    // Also re-measures when the track first becomes visible, e.g. when the menu drawer opens.
    const observer = new ResizeObserver(() => placeThumb(element, selector));
    observer.observe(element);
    return () => observer.disconnect();
  }, [selector]);

  return track;
}

function placeThumb(track: HTMLElement | null, selector: string) {
  if (!track) return;
  const active = track.querySelector<HTMLElement>(selector);
  if (!active) {
    delete track.dataset.thumb;
    return;
  }
  track.style.setProperty('--thumb-x', `${active.offsetLeft}px`);
  track.style.setProperty('--thumb-y', `${active.offsetTop}px`);
  track.style.setProperty('--thumb-w', `${active.offsetWidth}px`);
  track.style.setProperty('--thumb-h', `${active.offsetHeight}px`);
  track.dataset.thumb = 'on';
}
