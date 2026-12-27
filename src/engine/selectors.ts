import {
  COLOR_GROUP_TILES,
  PURCHASABLE_TILE_IDS,
  STATION_IDS,
  UTILITY_IDS,
  getTileById,
} from '../data/boardData';
import type { ColorGroup, GamePhase, GameState, PlayerId } from '../types/game';

export const MANAGEMENT_PHASES: ReadonlySet<GamePhase> = new Set<GamePhase>([
  'AWAIT_ROLL',
  'JAIL_DECISION',
  'AWAIT_END_TURN',
  'DEBT_RESOLUTION',
]);

export function getOpponentId(playerId: PlayerId): PlayerId {
  return playerId === 'p1' ? 'p2' : 'p1';
}

export function getOwnedTileIds(state: GameState, playerId: PlayerId): number[] {
  return PURCHASABLE_TILE_IDS.filter((id) => state.properties[id]?.owner === playerId);
}

export function getOwnedColorGroupTileIds(
  state: GameState,
  playerId: PlayerId,
  group: ColorGroup,
): number[] {
  return COLOR_GROUP_TILES[group].filter((id) => state.properties[id]?.owner === playerId);
}

export function hasCompleteColorGroup(
  state: GameState,
  playerId: PlayerId,
  group: ColorGroup,
): boolean {
  return COLOR_GROUP_TILES[group].every((id) => state.properties[id]?.owner === playerId);
}

export function isColorGroupMortgaged(state: GameState, group: ColorGroup): boolean {
  return COLOR_GROUP_TILES[group].some((id) => state.properties[id]?.mortgaged === true);
}

export function hasAnyBuildingsInGroup(state: GameState, group: ColorGroup): boolean {
  return COLOR_GROUP_TILES[group].some((id) => (state.properties[id]?.houses ?? 0) > 0);
}

export function getSellHotelTargetLevel(state: GameState): 0 | 1 | 2 | 3 | 4 {
  if (state.bankHouses >= 4) return 4;
  return Math.max(0, state.bankHouses) as 0 | 1 | 2 | 3;
}

function canPlayerManageInPhase(state: GameState, playerId: PlayerId): { allowed: boolean; reason?: string } {
  if (!MANAGEMENT_PHASES.has(state.phase)) {
    return { allowed: false, reason: 'Không thể thao tác tài sản ở giai đoạn này.' };
  }
  if (state.players[playerId].bankrupt) {
    return { allowed: false, reason: 'Người chơi đã phá sản.' };
  }
  if (state.phase === 'DEBT_RESOLUTION') {
    if (state.pendingDebt?.debtorId !== playerId) {
      return { allowed: false, reason: 'Đang chờ người nợ xử lý khoản thanh toán.' };
    }
    return { allowed: true };
  }
  if (state.currentPlayerId !== playerId) {
    return { allowed: false, reason: 'Chưa tới lượt của bạn.' };
  }
  return { allowed: true };
}

export function canBuildOnTile(
  state: GameState,
  playerId: PlayerId,
  tileId: number,
): { allowed: boolean; reason?: string } {
  const phaseCheck = canPlayerManageInPhase(state, playerId);
  if (!phaseCheck.allowed) return phaseCheck;

  const tile = getTileById(tileId);
  const prop = state.properties[tileId];
  if (tile.type !== 'property' || !tile.colorGroup || tile.houseCost === undefined) {
    return { allowed: false, reason: 'Ô này không thể xây nhà.' };
  }
  if (!prop || prop.owner !== playerId) {
    return { allowed: false, reason: 'Bạn không sở hữu ô đất này.' };
  }
  if (!hasCompleteColorGroup(state, playerId, tile.colorGroup)) {
    return { allowed: false, reason: 'Cần sở hữu trọn bộ màu để xây nhà.' };
  }
  if (isColorGroupMortgaged(state, tile.colorGroup)) {
    return { allowed: false, reason: 'Không thể xây nhà khi có ô trong nhóm đang thế chấp.' };
  }
  if (prop.houses >= 5) {
    return { allowed: false, reason: 'Ô này đã đạt cấp khách sạn tối đa.' };
  }

  const groupIds = COLOR_GROUP_TILES[tile.colorGroup];
  const minHouses = Math.min(...groupIds.map((id) => state.properties[id]?.houses ?? 0));
  if (prop.houses > minHouses) {
    return { allowed: false, reason: 'Phải xây đều các ô trong cùng nhóm màu.' };
  }

  if (prop.houses === 4) {
    if (state.bankHotels <= 0) {
      return { allowed: false, reason: 'Ngân hàng đã hết khách sạn.' };
    }
  } else if (state.bankHouses <= 0) {
    return { allowed: false, reason: 'Ngân hàng đã hết nhà.' };
  }

  if (state.players[playerId].cash < tile.houseCost) {
    return { allowed: false, reason: 'Không đủ tiền để xây.' };
  }

  return { allowed: true };
}

export function canSellOnTile(
  state: GameState,
  playerId: PlayerId,
  tileId: number,
): { allowed: boolean; reason?: string; refund?: number; targetHouses?: 0 | 1 | 2 | 3 | 4 } {
  const phaseCheck = canPlayerManageInPhase(state, playerId);
  if (!phaseCheck.allowed) return phaseCheck;

  const tile = getTileById(tileId);
  const prop = state.properties[tileId];
  if (tile.type !== 'property' || !tile.colorGroup || tile.houseCost === undefined) {
    return { allowed: false, reason: 'Ô này không có nhà để bán.' };
  }
  if (!prop || prop.owner !== playerId) {
    return { allowed: false, reason: 'Bạn không sở hữu ô đất này.' };
  }
  if (prop.houses <= 0) {
    return { allowed: false, reason: 'Ô này chưa có nhà để bán.' };
  }

  const groupIds = COLOR_GROUP_TILES[tile.colorGroup];
  const maxHouses = Math.max(...groupIds.map((id) => state.properties[id]?.houses ?? 0));
  if (prop.houses < maxHouses) {
    return { allowed: false, reason: 'Phải bán đều các ô trong cùng nhóm màu.' };
  }

  const targetHouses: 0 | 1 | 2 | 3 | 4 =
    prop.houses === 5 ? getSellHotelTargetLevel(state) : ((prop.houses - 1) as 0 | 1 | 2 | 3 | 4);
  const housesDropped = prop.houses - targetHouses;
  const refund = Math.floor((housesDropped * tile.houseCost) / 2);

  return { allowed: true, refund, targetHouses };
}

export function canMortgageTile(
  state: GameState,
  playerId: PlayerId,
  tileId: number,
): { allowed: boolean; reason?: string; value?: number } {
  const phaseCheck = canPlayerManageInPhase(state, playerId);
  if (!phaseCheck.allowed) return phaseCheck;

  const tile = getTileById(tileId);
  const prop = state.properties[tileId];
  if (tile.mortgageValue === undefined) {
    return { allowed: false, reason: 'Ô này không thể thế chấp.' };
  }
  if (!prop || prop.owner !== playerId) {
    return { allowed: false, reason: 'Bạn không sở hữu ô này.' };
  }
  if (prop.mortgaged) {
    return { allowed: false, reason: 'Ô này đã được thế chấp.' };
  }
  if (tile.colorGroup && hasAnyBuildingsInGroup(state, tile.colorGroup)) {
    return { allowed: false, reason: 'Phải bán hết nhà trong nhóm màu trước khi thế chấp.' };
  }

  return { allowed: true, value: tile.mortgageValue };
}

export function canUnmortgageTile(
  state: GameState,
  playerId: PlayerId,
  tileId: number,
): { allowed: boolean; reason?: string; cost?: number } {
  const phaseCheck = canPlayerManageInPhase(state, playerId);
  if (!phaseCheck.allowed) return phaseCheck;

  const tile = getTileById(tileId);
  const prop = state.properties[tileId];
  if (tile.mortgageValue === undefined) {
    return { allowed: false, reason: 'Ô này không thể chuộc.' };
  }
  if (!prop || prop.owner !== playerId) {
    return { allowed: false, reason: 'Bạn không sở hữu ô này.' };
  }
  if (!prop.mortgaged) {
    return { allowed: false, reason: 'Ô này không ở trạng thái thế chấp.' };
  }

  const cost = tile.unmortgageCost ?? Math.ceil((tile.mortgageValue * 11) / 10);
  if (state.players[playerId].cash < cost) {
    return { allowed: false, reason: 'Không đủ tiền để chuộc tài sản.' };
  }

  return { allowed: true, cost };
}

export function canTradeTile(
  state: GameState,
  playerId: PlayerId,
  tileId: number,
): { allowed: boolean; reason?: string } {
  const tile = getTileById(tileId);
  const prop = state.properties[tileId];
  if (tile.type !== 'property' && tile.type !== 'station' && tile.type !== 'utility') {
    return { allowed: false, reason: 'Ô này không thể giao dịch.' };
  }
  if (!prop || prop.owner !== playerId) {
    return { allowed: false, reason: 'Người chơi không sở hữu ô này.' };
  }
  if (tile.colorGroup && hasAnyBuildingsInGroup(state, tile.colorGroup)) {
    return { allowed: false, reason: 'Không thể giao dịch ô thuộc nhóm màu đang có nhà.' };
  }
  return { allowed: true };
}

/**
 * 10% Income Tax based on cash + purchase price of owned tiles + full cost of buildings.
 */
export function computeIncomeTax10Percent(state: GameState, playerId: PlayerId): number {
  const player = state.players[playerId];
  let totalAssets = player.cash;
  for (const tileId of getOwnedTileIds(state, playerId)) {
    const tile = getTileById(tileId);
    const prop = state.properties[tileId];
    totalAssets += tile.price ?? 0;
    totalAssets += (prop?.houses ?? 0) * (tile.houseCost ?? 0);
  }
  return Math.floor(totalAssets / 10);
}

/**
 * Net worth for rankings and Victory screen:
 * cash + (mortgaged ? mortgageValue : price) + full building cost (houses * houseCost, hotel = 5).
 */
export function computeNetWorth(state: GameState, playerId: PlayerId): number {
  const player = state.players[playerId];
  let total = player.cash;
  for (const tileId of getOwnedTileIds(state, playerId)) {
    const tile = getTileById(tileId);
    const prop = state.properties[tileId];
    if (!prop) continue;
    total += prop.mortgaged ? (tile.mortgageValue ?? 0) : (tile.price ?? 0);
    total += prop.houses * (tile.houseCost ?? 0);
  }
  return total;
}

/**
 * Maximum cash a player could raise by selling all buildings at 50% and mortgaging all unmortgaged tiles.
 */
export function computeMaxLiquidatableCash(state: GameState, playerId: PlayerId): number {
  const player = state.players[playerId];
  let total = player.cash;
  for (const tileId of getOwnedTileIds(state, playerId)) {
    const tile = getTileById(tileId);
    const prop = state.properties[tileId];
    if (!prop) continue;
    if (prop.houses > 0 && tile.houseCost !== undefined) {
      total += Math.floor((prop.houses * tile.houseCost) / 2);
    }
    if (!prop.mortgaged && tile.mortgageValue !== undefined) {
      total += tile.mortgageValue;
    }
  }
  return total;
}

export function computeRent(
  state: GameState,
  tileId: number,
  diceTotal: number,
  options?: { doubleStation?: boolean; forceUtility10x?: boolean },
): number {
  const tile = getTileById(tileId);
  const prop = state.properties[tileId];
  if (!prop || !prop.owner || prop.mortgaged) return 0;

  if (tile.type === 'property') {
    if (!tile.rents) return 0;
    if (prop.houses > 0) {
      return tile.rents[prop.houses];
    }
    const hasMonopoly = tile.colorGroup
      ? hasCompleteColorGroup(state, prop.owner, tile.colorGroup)
      : false;
    return hasMonopoly ? tile.rents[0] * 2 : tile.rents[0];
  }

  if (tile.type === 'station') {
    const ownedCount = STATION_IDS.filter((id) => state.properties[id]?.owner === prop.owner).length;
    const baseRent = tile.rents?.[Math.max(0, ownedCount - 1)] ?? 0;
    return options?.doubleStation ? baseRent * 2 : baseRent;
  }

  if (tile.type === 'utility') {
    if (options?.forceUtility10x) {
      return diceTotal * 10;
    }
    const ownedCount = UTILITY_IDS.filter((id) => state.properties[id]?.owner === prop.owner).length;
    const multiplier = ownedCount >= 2 ? 10 : 4;
    return diceTotal * multiplier;
  }

  return 0;
}
