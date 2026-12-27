import type { PlayerId } from '../../types/game';

export type TileSide = 'corner' | 'bottom' | 'left' | 'top' | 'right';

export interface TileGridPosition {
  row: number; // 1..11 (CSS Grid 1-indexed)
  col: number; // 1..11 (CSS Grid 1-indexed)
  side: TileSide;
  xPct: number; // 0..100 exact center X inside .board-grid
  yPct: number; // 0..100 exact center Y inside .board-grid
  isRightEdge: boolean;
  isBottomEdge: boolean;
}

const CORNER_UNITS = 1.45;
const NORMAL_UNITS = 1;
const TOTAL_UNITS = CORNER_UNITS + 9 * NORMAL_UNITS + CORNER_UNITS; // 11.9

function trackCenterPct(index1Based: number): number {
  let units: number;
  if (index1Based === 1) {
    units = CORNER_UNITS / 2; // 0.725
  } else if (index1Based === 11) {
    units = TOTAL_UNITS - CORNER_UNITS / 2; // 11.175
  } else {
    units = CORNER_UNITS + (index1Based - 2) * NORMAL_UNITS + NORMAL_UNITS / 2;
  }
  return (units / TOTAL_UNITS) * 100;
}

export function getTileGridPosition(tileId: number): TileGridPosition {
  const id = ((tileId % 40) + 40) % 40;
  let row = 11;
  let col = 11;
  let side: TileSide = 'corner';

  if (id === 0) {
    row = 11;
    col = 11;
    side = 'corner';
  } else if (id > 0 && id < 10) {
    row = 11;
    col = 11 - id;
    side = 'bottom';
  } else if (id === 10) {
    row = 11;
    col = 1;
    side = 'corner';
  } else if (id > 10 && id < 20) {
    row = 11 - (id - 10);
    col = 1;
    side = 'left';
  } else if (id === 20) {
    row = 1;
    col = 1;
    side = 'corner';
  } else if (id > 20 && id < 30) {
    row = 1;
    col = 1 + (id - 20);
    side = 'top';
  } else if (id === 30) {
    row = 1;
    col = 11;
    side = 'corner';
  } else {
    row = 1 + (id - 30);
    col = 11;
    side = 'right';
  }

  return {
    row,
    col,
    side,
    xPct: trackCenterPct(col),
    yPct: trackCenterPct(row),
    isRightEdge: col === 11,
    isBottomEdge: row === 11,
  };
}

/**
 * Exact pixel-percentage position for a player token on the board grid.
 * Separates Tile 10 "Trong tù" (top-right inner cell) from "Chỉ thăm" (bottom-left L-rim),
 * and offsets pawns side-by-side when both share the same area.
 */
export function getTokenCoords(
  tileId: number,
  playerId: PlayerId,
  options: {
    inJail: boolean;
    sharedWithOther: boolean;
  }
): { xPct: number; yPct: number } {
  const id = ((tileId % 40) + 40) % 40;
  const sideSign = playerId === 'p1' ? -1 : 1;

  // Special handling for Tile 10: Jail cell vs Just Visiting rim
  if (id === 10) {
    if (options.inJail) {
      // Inner Jail cell occupies x: [0.493..1.45], y: [10.45..11.407]
      const baseX = (0.97 / TOTAL_UNITS) * 100;
      const baseY = (10.93 / TOTAL_UNITS) * 100;
      const dx = options.sharedWithOther ? sideSign * 1.45 : 0;
      const dy = options.sharedWithOther ? sideSign * 1.15 : 0;
      return { xPct: baseX + dx, yPct: baseY + dy };
    }
    // Just Visiting L-rim (left edge & bottom edge of tile 10)
    if (options.sharedWithOther) {
      return playerId === 'p1'
        ? { xPct: (0.27 / TOTAL_UNITS) * 100, yPct: (11.12 / TOTAL_UNITS) * 100 }
        : { xPct: (0.82 / TOTAL_UNITS) * 100, yPct: (11.63 / TOTAL_UNITS) * 100 };
    }
    return { xPct: (0.29 / TOTAL_UNITS) * 100, yPct: (11.58 / TOTAL_UNITS) * 100 };
  }

  const pos = getTileGridPosition(id);
  let xPct = pos.xPct;
  let yPct = pos.yPct;

  // Slight inward-away-from-color-bar offset on property sides so pawns sit cleanly on body
  if (pos.side === 'bottom') {
    yPct += 1.05;
    if (options.sharedWithOther) xPct += sideSign * 1.65;
  } else if (pos.side === 'top') {
    yPct -= 1.05;
    if (options.sharedWithOther) xPct += sideSign * 1.65;
  } else if (pos.side === 'left') {
    xPct -= 1.05;
    if (options.sharedWithOther) yPct += sideSign * 1.65;
  } else if (pos.side === 'right') {
    xPct += 1.05;
    if (options.sharedWithOther) yPct += sideSign * 1.65;
  } else if (options.sharedWithOther) {
    // Corners 0, 20, 30
    xPct += sideSign * 1.9;
    yPct += sideSign * 1.25;
  }

  return { xPct, yPct };
}
