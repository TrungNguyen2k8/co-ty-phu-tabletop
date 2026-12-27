import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { useRotatedDragScroll } from '../src/hooks/useRotatedDragScroll';
import type { PlayerId } from '../src/types/game';

interface HarnessProps {
  playerId: PlayerId;
  onButtonClick?: () => void;
}

function ScrollHarness({ playerId, onButtonClick }: HarnessProps) {
  const scrollRef = useRotatedDragScroll<HTMLDivElement>(playerId);
  return (
    <div ref={scrollRef} data-testid="scroller">
      <button type="button" data-testid="chip" onClick={onButtonClick}>
        Chip
      </button>
    </div>
  );
}

function setOverflow(el: HTMLElement, scrollWidth: number, clientWidth: number, scrollLeft = 0) {
  Object.defineProperty(el, 'scrollWidth', { configurable: true, value: scrollWidth });
  Object.defineProperty(el, 'clientWidth', { configurable: true, value: clientWidth });
  el.scrollLeft = scrollLeft;
}

function dispatchPointer(
  target: EventTarget,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  init: { pointerId?: number; clientY?: number; pointerType?: string; button?: number },
) {
  const ev = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    button: init.button ?? 0,
    clientY: init.clientY ?? 0,
  });
  Object.defineProperty(ev, 'pointerId', { configurable: true, value: init.pointerId ?? 1 });
  Object.defineProperty(ev, 'pointerType', {
    configurable: true,
    value: init.pointerType ?? 'touch',
  });
  target.dispatchEvent(ev);
  return ev;
}

describe('useRotatedDragScroll', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1);
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('maps vertical drag UP for p1 (rotate 90deg) to increasing scrollLeft', () => {
    const { getByTestId } = render(<ScrollHarness playerId="p1" />);
    const scroller = getByTestId('scroller');
    setOverflow(scroller, 800, 300, 0);

    dispatchPointer(scroller, 'pointerdown', { pointerId: 1, clientY: 200 });
    dispatchPointer(scroller, 'pointermove', { pointerId: 1, clientY: 140 });
    dispatchPointer(scroller, 'pointerup', { pointerId: 1, clientY: 140 });

    expect(scroller.scrollLeft).toBe(60);
  });

  it('maps vertical drag DOWN for p2 (rotate -90deg) to increasing scrollLeft', () => {
    const { getByTestId } = render(<ScrollHarness playerId="p2" />);
    const scroller = getByTestId('scroller');
    setOverflow(scroller, 800, 300, 0);

    dispatchPointer(scroller, 'pointerdown', { pointerId: 2, clientY: 100 });
    dispatchPointer(scroller, 'pointermove', { pointerId: 2, clientY: 160 });
    dispatchPointer(scroller, 'pointerup', { pointerId: 2, clientY: 160 });

    expect(scroller.scrollLeft).toBe(60);
  });

  it('does not suppress click for short taps under 8px threshold', () => {
    const onClick = vi.fn();
    const { getByTestId } = render(<ScrollHarness playerId="p1" onButtonClick={onClick} />);
    const scroller = getByTestId('scroller');
    const chip = getByTestId('chip');
    setOverflow(scroller, 800, 300, 0);

    dispatchPointer(chip, 'pointerdown', { pointerId: 1, clientY: 200 });
    dispatchPointer(chip, 'pointermove', { pointerId: 1, clientY: 197 }); // 3px < 8px
    dispatchPointer(chip, 'pointerup', { pointerId: 1, clientY: 197 });
    chip.click();

    expect(scroller.scrollLeft).toBe(0);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('suppresses trailing synthetic click after a drag >= 8px and clears after one click', () => {
    const onClick = vi.fn();
    const { getByTestId } = render(<ScrollHarness playerId="p1" onButtonClick={onClick} />);
    const scroller = getByTestId('scroller');
    const chip = getByTestId('chip');
    setOverflow(scroller, 800, 300, 0);

    dispatchPointer(chip, 'pointerdown', { pointerId: 1, clientY: 200 });
    dispatchPointer(chip, 'pointermove', { pointerId: 1, clientY: 140 }); // 60px >= 8px
    dispatchPointer(chip, 'pointerup', { pointerId: 1, clientY: 140 });

    // Trailing click immediately after drag should be swallowed in capture phase
    chip.click();
    expect(onClick).toHaveBeenCalledTimes(0);

    // Next genuine click should go through
    chip.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('converts vertical wheel delta to scrollLeft when overflow exists', () => {
    const { getByTestId } = render(<ScrollHarness playerId="p1" />);
    const scroller = getByTestId('scroller');
    setOverflow(scroller, 800, 300, 20);

    const wheelEv = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaY: 95,
      deltaX: 10,
    });
    scroller.dispatchEvent(wheelEv);

    expect(wheelEv.defaultPrevented).toBe(true);
    expect(scroller.scrollLeft).toBe(115);
  });

  it('does not hijack wheel events when there is no horizontal overflow', () => {
    const { getByTestId } = render(<ScrollHarness playerId="p1" />);
    const scroller = getByTestId('scroller');
    setOverflow(scroller, 300, 300, 0);

    const wheelEv = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaY: 50,
    });
    scroller.dispatchEvent(wheelEv);

    expect(wheelEv.defaultPrevented).toBe(false);
    expect(scroller.scrollLeft).toBe(0);
  });

  it('clears click suppression after timeout if no synthetic click fires', () => {
    const onClick = vi.fn();
    const { getByTestId } = render(<ScrollHarness playerId="p1" onButtonClick={onClick} />);
    const scroller = getByTestId('scroller');
    const chip = getByTestId('chip');
    setOverflow(scroller, 800, 300, 0);

    dispatchPointer(chip, 'pointerdown', { pointerId: 1, clientY: 200 });
    dispatchPointer(chip, 'pointermove', { pointerId: 1, clientY: 160 });
    dispatchPointer(chip, 'pointerup', { pointerId: 1, clientY: 160 });

    vi.advanceTimersByTime(85);
    chip.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('handles pointercancel after dragging and cancels momentum on unmount', () => {
    const onClick = vi.fn();
    const { getByTestId, unmount } = render(
      <ScrollHarness playerId="p2" onButtonClick={onClick} />,
    );
    const scroller = getByTestId('scroller');
    const chip = getByTestId('chip');
    setOverflow(scroller, 800, 300, 0);

    dispatchPointer(chip, 'pointerdown', { pointerId: 1, clientY: 100 });
    vi.advanceTimersByTime(16);
    dispatchPointer(chip, 'pointermove', { pointerId: 1, clientY: 150 });
    dispatchPointer(chip, 'pointercancel', { pointerId: 1, clientY: 150 });

    expect(scroller.scrollLeft).toBe(50);
    unmount();
    expect(window.cancelAnimationFrame).toHaveBeenCalled();
  });
});
