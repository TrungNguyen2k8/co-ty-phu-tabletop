import type { BoardTile, ColorGroup } from '../types/game';

function calcMortgage(price: number): { mortgageValue: number; unmortgageCost: number } {
  const mortgageValue = price / 2;
  // Exact 10% interest rounded up (avoids IEEE-754 drift like 50 * 1.1 === 55.00000000000001).
  const unmortgageCost = Math.ceil((mortgageValue * 11) / 10);
  return { mortgageValue, unmortgageCost };
}

function makeProperty(
  id: number,
  name: string,
  colorGroup: ColorGroup,
  colorHex: string,
  price: number,
  rents: readonly [number, number, number, number, number, number],
  houseCost: number,
): BoardTile {
  const { mortgageValue, unmortgageCost } = calcMortgage(price);
  return {
    id,
    name,
    type: 'property',
    colorGroup,
    colorHex,
    price,
    rents,
    houseCost,
    mortgageValue,
    unmortgageCost,
  };
}

function makeStation(id: number, name: string): BoardTile {
  const price = 200;
  const { mortgageValue, unmortgageCost } = calcMortgage(price);
  return {
    id,
    name,
    type: 'station',
    price,
    rents: [25, 50, 100, 200, 0, 0],
    mortgageValue,
    unmortgageCost,
  };
}

function makeUtility(id: number, name: string): BoardTile {
  const price = 150;
  const { mortgageValue, unmortgageCost } = calcMortgage(price);
  return {
    id,
    name,
    type: 'utility',
    price,
    mortgageValue,
    unmortgageCost,
  };
}

export const BOARD_TILES: readonly BoardTile[] = [
  { id: 0, name: 'BẮT ĐẦU', type: 'go' },
  makeProperty(1, 'TÂN KỲ TÂN QUÝ', 'brown', '#8B4513', 60, [2, 10, 30, 90, 160, 250], 50),
  { id: 2, name: 'KHÍ VẬN', type: 'community' },
  makeProperty(3, 'LŨY BÁN BÍCH', 'brown', '#8B4513', 60, [4, 20, 60, 180, 320, 450], 50),
  { id: 4, name: 'THUẾ THU NHẬP', type: 'tax', taxType: 'income' },
  makeStation(5, 'BẾN XE CẦN GIUỘC'),
  makeProperty(6, 'QUANG TRUNG', 'light_blue', '#87CEEB', 100, [6, 30, 90, 270, 400, 550], 50),
  { id: 7, name: 'CƠ HỘI', type: 'chance' },
  makeProperty(8, 'NGUYỄN KIỆM', 'light_blue', '#87CEEB', 100, [6, 30, 90, 270, 400, 550], 50),
  makeProperty(9, 'CỘNG HÒA', 'light_blue', '#87CEEB', 120, [8, 40, 100, 300, 450, 600], 50),
  { id: 10, name: 'Ở TÙ / THĂM TÙ', type: 'jail' },
  makeProperty(11, 'HOÀNG VĂN THỤ', 'teal', '#008B8B', 140, [10, 50, 150, 450, 625, 750], 100),
  makeUtility(12, 'CÔNG TY ĐIỆN LỰC'),
  makeProperty(13, 'TRƯỜNG CHINH', 'teal', '#008B8B', 140, [10, 50, 150, 450, 625, 750], 100),
  makeProperty(14, 'LÊ ĐẠI HÀNH', 'teal', '#008B8B', 160, [12, 60, 180, 500, 700, 900], 100),
  makeStation(15, 'BẾN XE MIỀN ĐÔNG'),
  makeProperty(16, 'NGUYỄN TRI PHƯƠNG', 'magenta', '#D81B60', 180, [14, 70, 200, 550, 750, 950], 100),
  { id: 17, name: 'KHÍ VẬN', type: 'community' },
  makeProperty(18, 'KHA VẠN CÂN', 'magenta', '#D81B60', 180, [14, 70, 200, 550, 750, 950], 100),
  makeProperty(19, 'PHẠM THẾ HIỂN', 'magenta', '#D81B60', 200, [16, 80, 220, 600, 800, 1000], 100),
  { id: 20, name: 'BÃI ĐẬU XE MIỄN PHÍ', type: 'free_parking' },
  makeProperty(21, 'HUỲNH TẤN PHÁT', 'orange_red', '#F4511E', 220, [18, 90, 250, 700, 875, 1050], 150),
  { id: 22, name: 'CƠ HỘI', type: 'chance' },
  makeProperty(23, 'HÙNG VƯƠNG', 'orange_red', '#F4511E', 220, [18, 90, 250, 700, 875, 1050], 150),
  makeProperty(24, 'HẬU GIANG', 'orange_red', '#F4511E', 240, [20, 100, 300, 750, 925, 1100], 150),
  makeStation(25, 'BẾN XE CHỢ LỚN'),
  makeProperty(26, 'AN DƯƠNG VƯƠNG', 'yellow', '#FDD835', 260, [22, 110, 330, 800, 975, 1150], 150),
  makeProperty(27, 'NGUYỄN TRÃI', 'yellow', '#FDD835', 260, [22, 110, 330, 800, 975, 1150], 150),
  makeUtility(28, 'CÔNG TY CẤP NƯỚC'),
  makeProperty(29, 'NGUYỄN TẤT THÀNH', 'yellow', '#FDD835', 280, [24, 120, 360, 850, 1025, 1200], 150),
  { id: 30, name: 'VÀO TÙ', type: 'go_to_jail' },
  makeProperty(31, 'HAI BÀ TRƯNG', 'sky_blue', '#29B6F6', 300, [26, 130, 390, 900, 1100, 1275], 200),
  makeProperty(32, 'VÕ THỊ SÁU', 'sky_blue', '#29B6F6', 300, [26, 130, 390, 900, 1100, 1275], 200),
  { id: 33, name: 'KHÍ VẬN', type: 'community' },
  makeProperty(34, 'LƯƠNG ĐỊNH CỦA', 'sky_blue', '#29B6F6', 320, [28, 150, 450, 1000, 1200, 1400], 200),
  makeStation(35, 'BẾN XE MIỀN TÂY'),
  { id: 36, name: 'CƠ HỘI', type: 'chance' },
  makeProperty(37, 'LÊ LỢI', 'dark_blue', '#1565C0', 350, [35, 175, 500, 1100, 1300, 1500], 200),
  { id: 38, name: 'THUẾ ĐẶC BIỆT', type: 'tax', taxType: 'luxury' },
  makeProperty(39, 'NGUYỄN HUỆ', 'dark_blue', '#1565C0', 400, [50, 200, 600, 1400, 1700, 2000], 200),
];

export const COLOR_GROUP_TILES: Record<ColorGroup, readonly number[]> = {
  brown: [1, 3],
  light_blue: [6, 8, 9],
  teal: [11, 13, 14],
  magenta: [16, 18, 19],
  orange_red: [21, 23, 24],
  yellow: [26, 27, 29],
  sky_blue: [31, 32, 34],
  dark_blue: [37, 39],
};

export const STATION_IDS = [5, 15, 25, 35] as const;

export const UTILITY_IDS = [12, 28] as const;

export const PURCHASABLE_TILE_IDS: readonly number[] = BOARD_TILES
  .filter((tile) => tile.type === 'property' || tile.type === 'station' || tile.type === 'utility')
  .map((tile) => tile.id);

export const COLOR_GROUP_LABELS: Record<ColorGroup, string> = {
  brown: 'Nâu',
  light_blue: 'Xanh nhạt',
  teal: 'Xanh cổ vịt',
  magenta: 'Hồng đậm',
  orange_red: 'Đỏ cam',
  yellow: 'Vàng',
  sky_blue: 'Xanh da trời',
  dark_blue: 'Xanh dương đậm',
};

export function getTileById(id: number): BoardTile {
  const tile = BOARD_TILES[id];
  if (!tile) {
    throw new RangeError(`Invalid tile id: ${id}`);
  }
  return tile;
}
