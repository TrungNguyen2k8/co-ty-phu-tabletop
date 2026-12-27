import { useEffect, useRef, type RefObject } from 'react';
import type { PlayerId } from '../types/game';

const DRAG_THRESHOLD = 8;
const MOMENTUM_DECAY = 0.92;
const MIN_VELOCITY = 0.4;
const CLICK_SUPPRESS_TIMEOUT_MS = 80;

/**
 * Enables smooth vertical-drag-to-horizontal-scroll inside CSS-rotated (±90deg)
 * player panels on Windows touchscreens (e.g. HP Envy) where native overflow
 * scrolling maps gestures to the wrong axis or gets stolen by the OS.
 */
export function useRotatedDragScroll<T extends HTMLElement = HTMLDivElement>(
  playerId: PlayerId,
): RefObject<T | null> {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const sign = playerId === 'p1' ? -1 : 1;

    let activePointerId: number | null = null;
    let isDragging = false;
    let hasCapture = false;
    let startY = 0;
    let startScrollLeft = 0;
    let lastScrollLeft = 0;
    let lastTime = 0;
    let velocity = 0; // px per ~16.67ms frame

    let rafId: number | null = null;
    let suppressNextClick = false;
    let suppressTimer: number | null = null;

    const cancelMomentum = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const clearSuppressTimer = () => {
      if (suppressTimer !== null) {
        window.clearTimeout(suppressTimer);
        suppressTimer = null;
      }
    };

    const safeReleaseCapture = (pointerId: number) => {
      if (!hasCapture) return;
      hasCapture = false;
      try {
        el.releasePointerCapture?.(pointerId);
      } catch {
        // Ignore if capture was already lost or unsupported in environment.
      }
    };

    const startMomentum = () => {
      cancelMomentum();
      if (Math.abs(velocity) < MIN_VELOCITY) return;
      if (el.scrollWidth <= el.clientWidth) return;

      const step = () => {
        velocity *= MOMENTUM_DECAY;
        if (Math.abs(velocity) < MIN_VELOCITY) {
          rafId = null;
          return;
        }

        const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
        const nextScroll = el.scrollLeft + velocity;

        if (nextScroll <= 0) {
          el.scrollLeft = 0;
          rafId = null;
          return;
        }
        if (nextScroll >= maxScroll) {
          el.scrollLeft = maxScroll;
          rafId = null;
          return;
        }

        el.scrollLeft = nextScroll;
        rafId = window.requestAnimationFrame(step);
      };

      rafId = window.requestAnimationFrame(step);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      cancelMomentum();
      activePointerId = e.pointerId;
      isDragging = false;
      hasCapture = false;
      startY = e.clientY;
      startScrollLeft = el.scrollLeft;
      lastScrollLeft = el.scrollLeft;
      lastTime = performance.now();
      velocity = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activePointerId !== e.pointerId) return;

      const rawDelta = e.clientY - startY;
      if (!isDragging) {
        if (Math.abs(rawDelta) < DRAG_THRESHOLD) return;
        isDragging = true;
        try {
          el.setPointerCapture?.(e.pointerId);
          hasCapture = true;
        } catch {
          hasCapture = false;
        }
      }

      const deltaScroll = rawDelta * sign;
      const targetScroll = startScrollLeft + deltaScroll;
      el.scrollLeft = targetScroll;

      const now = performance.now();
      const dt = now - lastTime;
      const currentScroll = el.scrollLeft;
      if (dt > 0) {
        velocity = ((currentScroll - lastScrollLeft) / dt) * 16.67;
      }
      lastScrollLeft = currentScroll;
      lastTime = now;
    };

    const onPointerEnd = (e: PointerEvent) => {
      if (activePointerId !== e.pointerId) return;

      const wasDragging = isDragging;
      safeReleaseCapture(e.pointerId);
      activePointerId = null;
      isDragging = false;

      if (wasDragging) {
        suppressNextClick = true;
        clearSuppressTimer();
        suppressTimer = window.setTimeout(() => {
          suppressNextClick = false;
          suppressTimer = null;
        }, CLICK_SUPPRESS_TIMEOUT_MS);
        startMomentum();
      }
    };

    const onClickCapture = (e: MouseEvent) => {
      if (!suppressNextClick) return;
      e.preventDefault();
      e.stopPropagation();
      suppressNextClick = false;
      clearSuppressTimer();
    };

    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      e.preventDefault();
      el.scrollLeft += Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    };

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerEnd);
    el.addEventListener('pointercancel', onPointerEnd);
    el.addEventListener('click', onClickCapture, true);
    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      cancelMomentum();
      clearSuppressTimer();
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerEnd);
      el.removeEventListener('pointercancel', onPointerEnd);
      el.removeEventListener('click', onClickCapture, true);
      el.removeEventListener('wheel', onWheel);
    };
  }, [playerId]);

  return ref;
}
