import { STATION_IDS } from '../data/boardData';
import { getCardById } from '../data/cardsData';
import type { GameState, PlayerId } from '../types/game';
import {
  addLog,
  adjustPlayerCash,
  chargePlayer,
  getPostResolutionPhase,
  movePlayerBackwardSteps,
  movePlayerToTile,
  sendToJail,
  updatePlayer,
} from './rules';
import { getOpponentId, getOwnedTileIds } from './selectors';

function findNearestUtilityId(position: number): number {
  if (position < 12 || position >= 28) return 12;
  return 28;
}

function findNearestStationId(position: number): number {
  for (const stationId of STATION_IDS) {
    if (stationId > position) return stationId;
  }
  return STATION_IDS[0];
}

function computeRepairsCost(
  state: GameState,
  playerId: PlayerId,
  perHouse: number,
  perHotel: number,
): number {
  let houses = 0;
  let hotels = 0;
  for (const tileId of getOwnedTileIds(state, playerId)) {
    const prop = state.properties[tileId];
    if (!prop) continue;
    if (prop.houses === 5) {
      hotels += 1;
    } else {
      houses += prop.houses;
    }
  }
  return houses * perHouse + hotels * perHotel;
}

export function applyActiveCard(state: GameState): GameState {
  if (state.phase !== 'CARD_DISPLAY' || !state.activeCard) {
    return state;
  }

  const { deck, cardId } = state.activeCard;
  const card = getCardById(deck, cardId);
  const playerId = state.currentPlayerId;
  const opponentId = getOpponentId(playerId);
  const player = state.players[playerId];
  const diceTotal = state.dice[0] + state.dice[1];

  let next: GameState = {
    ...state,
    activeCard: null,
    activeTileId: null,
  };

  // Return card to bottom of its deck unless it is Get Out Of Jail Free (kept by player).
  if (card.effect.kind !== 'get_out_of_jail') {
    if (deck === 'chance') {
      next = { ...next, chanceDeck: [...next.chanceDeck, cardId] };
    } else {
      next = { ...next, communityDeck: [...next.communityDeck, cardId] };
    }
  }

  const postPhase = getPostResolutionPhase(next);
  next = addLog(next, `${player.name} thực hiện thẻ: ${card.title}.`);

  switch (card.effect.kind) {
    case 'move_to':
      return movePlayerToTile(
        next,
        playerId,
        card.effect.tileId,
        card.effect.collectGoIfPassed,
        diceTotal,
      );
    case 'move_nearest_utility': {
      const targetId = findNearestUtilityId(player.position);
      return movePlayerToTile(next, playerId, targetId, true, diceTotal, {
        utilityCardRoll: true,
      });
    }
    case 'move_nearest_station': {
      const targetId = findNearestStationId(player.position);
      return movePlayerToTile(next, playerId, targetId, true, diceTotal, {
        doubleStation: true,
      });
    }
    case 'move_back':
      return movePlayerBackwardSteps(next, playerId, card.effect.steps, diceTotal);
    case 'go_to_jail':
      return sendToJail(next, playerId, 'Vào Tù do thẻ bài! Không nhận $200.');
    case 'get_out_of_jail':
      next = updatePlayer(next, playerId, {
        jailCards: [...next.players[playerId].jailCards, deck],
      });
      next = addLog(next, `${player.name} giữ lại Thẻ Ra Tù Miễn Phí.`);
      return { ...next, phase: postPhase };
    case 'gain_cash':
      next = adjustPlayerCash(next, playerId, card.effect.amount, card.title);
      return { ...next, phase: postPhase };
    case 'pay_bank':
      return chargePlayer(next, playerId, 'bank', card.effect.amount, card.title, postPhase);
    case 'repairs': {
      const totalCost = computeRepairsCost(
        next,
        playerId,
        card.effect.perHouse,
        card.effect.perHotel,
      );
      if (totalCost === 0) {
        next = addLog(next, `${player.name} không có nhà/khách sạn để sửa chữa ($0).`);
        return { ...next, phase: postPhase };
      }
      return chargePlayer(next, playerId, 'bank', totalCost, card.title, postPhase);
    }
    case 'pay_opponent':
      return chargePlayer(next, playerId, opponentId, card.effect.amount, card.title, postPhase);
    case 'collect_from_opponent':
      // If opponent cannot afford the payment, DEBT_RESOLUTION opens targeting the opponent!
      return chargePlayer(next, opponentId, playerId, card.effect.amount, card.title, postPhase);
  }
}
