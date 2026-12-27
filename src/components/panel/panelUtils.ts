import { getTileById } from '../../data/boardData';
import type { BoardTile, ColorGroup } from '../../types/game';

const COLOR_GROUP_ORDER: Record<ColorGroup, number> = {
  brown: 0,
  light_blue: 1,
  teal: 2,
  magenta: 3,
  orange_red: 4,
  yellow: 5,
  sky_blue: 6,
  dark_blue: 7,
};

export function formatCash(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return amount < 0 ? `-$${formatted}` : `$${formatted}`;
}

export function isLightColor(hex?: string): boolean {
  if (!hex || !/^#([0-9a-fA-F]{6})$/.test(hex)) return true;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

export function getTileBandColor(tile: BoardTile): string {
  if (tile.type === 'property' && tile.colorHex) return tile.colorHex;
  if (tile.type === 'station') return '#2A2E2B';
  if (tile.type === 'utility') {
    return tile.id === 12 ? '#CA8A04' : '#0284C7';
  }
  return '#64748B';
}

export function getShortTileName(name: string): string {
  return name
    .replace(/^CÔNG TY /i, 'CT ')
    .replace(/^BẾN XE /i, 'BX ')
    .replace(/^NGUYỄN /i, 'NG. ')
    .replace(/^HOÀNG VĂN THỤ$/i, 'H. VĂN THỤ')
    .replace(/^PHẠM THẾ HIỂN$/i, 'P. THẾ HIỂN')
    .replace(/^LƯƠNG ĐỊNH CỦA$/i, 'L. ĐỊNH CỦA')
    .replace(/^TÂN KỲ TÂN QUÝ$/i, 'T.KỲ T.QUÝ')
    .replace(/^HUỲNH TẤN PHÁT$/i, 'H. TẤN PHÁT')
    .replace(/^AN DƯƠNG VƯƠNG$/i, 'A.D. VƯƠNG')
    .replace(/^NGUYỄN TRI PHƯƠNG$/i, 'N.T. PHƯƠNG')
    .replace(/^NGUYỄN TẤT THÀNH$/i, 'N.T. THÀNH');
}

export function sortOwnedTileIds(tileIds: number[]): number[] {
  return [...tileIds].sort((a, b) => {
    const ta = getTileById(a);
    const tb = getTileById(b);
    const rank = (t: BoardTile): number => {
      if (t.type === 'property' && t.colorGroup) return COLOR_GROUP_ORDER[t.colorGroup];
      if (t.type === 'station') return 8;
      if (t.type === 'utility') return 9;
      return 10;
    };
    const ra = rank(ta);
    const rb = rank(tb);
    return ra !== rb ? ra - rb : a - b;
  });
}

export function getTileRentSummary(tile: BoardTile): string {
  if (tile.type === 'property' && tile.rents) {
    return `Thuê trống: ${formatCash(tile.rents[0])} • KS: ${formatCash(tile.rents[5])}`;
  }
  if (tile.type === 'station') {
    return 'Thuê: $25 / $50 / $100 / $200';
  }
  if (tile.type === 'utility') {
    return 'Thuê: 4× xúc xắc (10× nếu đủ 2)';
  }
  return '';
}

export function getTileCategoryLabel(tile: BoardTile): string {
  if (tile.type === 'station') return 'Bến xe';
  if (tile.type === 'utility') return 'Tiện ích';
  return 'Đất';
}
