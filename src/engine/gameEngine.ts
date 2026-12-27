import { PURCHASABLE_TILE_IDS, getTileById } from '../data/boardData';
import { createShuffledDeck } from '../data/cardsData';
import type {
  GameAction,
  GameState,
  PlayerId,
  PropertyOwnership,
  SetupConfig,
} from '../types/game';
import { applyActiveCard } from './cardEffects';
import {
  addLog,
  adjustPlayerCash,
  applyDeclareBankruptcy,
  applyPayDebt,
  chargePlayer,
  getPostResolutionPhase,
  movePlayerForwardSteps,
  returnJailCardToDeck,
  rollDicePair,
  sendToJail,
  updatePlayer,
  updateProperty,
} from './rules';
import {
  MANAGEMENT_PHASES,
  canBuildOnTile,
  canMortgageTile,
  canSellOnTile,
  canTradeTile,
  canUnmortgageTile,
  computeIncomeTax10Percent,
  computeRent,
  getOpponentId,
  getSellHotelTargetLevel,
} from './selectors';

function createInitialProperties(): Record<number, PropertyOwnership> {
  const properties: Record<number, PropertyOwnership> = {};
  for (const id of PURCHASABLE_TILE_IDS) {
    properties[id] = { owner: null, houses: 0, mortgaged: false };
  }
  return properties;
}

export function createInitialSetupState(): GameState {
  return {
    version: 1,
    turn: 1,
    phase: 'SETUP',
    currentPlayerId: 'p1',
    players: {
      p1: {
        id: 'p1',
        name: 'Người chơi 1',
        tokenId: 'car',
        color: '#E53935',
        cash: 1500,
        position: 0,
        inJail: false,
        jailTurns: 0,
        jailCards: [],
        bankrupt: false,
      },
      p2: {
        id: 'p2',
        name: 'Người chơi 2',
        tokenId: 'hat',
        color: '#1E88E5',
        cash: 1500,
        position: 0,
        inJail: false,
        jailTurns: 0,
        jailCards: [],
        bankrupt: false,
      },
    },
    properties: createInitialProperties(),
    bankHouses: 32,
    bankHotels: 12,
    chanceDeck: [],
    communityDeck: [],
    dice: [1, 1],
    rollSeq: 0,
    consecutiveDoubles: 0,
    canRollAgain: false,
    activeCard: null,
    activeTileId: null,
    trade: null,
    pendingDebt: null,
    lastMovement: null,
    cashEvents: [],
    nextEventId: 1,
    logs: [],
    winnerId: null,
  };
}

export function createNewGameState(config: SetupConfig, rng: () => number = Math.random): GameState {
  const p1Name = config.p1.name.trim() || 'Người chơi 1';
  const p2Name = config.p2.name.trim() || 'Người chơi 2';
  const base: GameState = {
    version: 1,
    turn: 1,
    phase: 'AWAIT_ROLL',
    currentPlayerId: 'p1',
    players: {
      p1: {
        id: 'p1',
        name: p1Name,
        tokenId: config.p1.tokenId,
        color: config.p1.color,
        cash: config.startingCash,
        position: 0,
        inJail: false,
        jailTurns: 0,
        jailCards: [],
        bankrupt: false,
      },
      p2: {
        id: 'p2',
        name: p2Name,
        tokenId: config.p2.tokenId,
        color: config.p2.color,
        cash: config.startingCash,
        position: 0,
        inJail: false,
        jailTurns: 0,
        jailCards: [],
        bankrupt: false,
      },
    },
    properties: createInitialProperties(),
    bankHouses: 32,
    bankHotels: 12,
    chanceDeck: createShuffledDeck(rng),
    communityDeck: createShuffledDeck(rng),
    dice: [1, 1],
    rollSeq: 0,
    consecutiveDoubles: 0,
    canRollAgain: false,
    activeCard: null,
    activeTileId: null,
    trade: null,
    pendingDebt: null,
    lastMovement: null,
    cashEvents: [],
    nextEventId: 1,
    logs: [],
    winnerId: null,
  };
  return addLog(base, `Ván mới bắt đầu! ${p1Name} đi trước ($${config.startingCash}).`);
}

function hasDuplicateNumbers(values: number[]): boolean {
  return new Set(values).size !== values.length;
}

function isValidTrade(
  state: GameState,
  proposal: {
    fromId: PlayerId;
    toId: PlayerId;
    offerCash: number;
    requestCash: number;
    offerTileIds: number[];
    requestTileIds: number[];
    offerJailCards: number;
    requestJailCards: number;
  },
): boolean {
  const {
    fromId,
    toId,
    offerCash,
    requestCash,
    offerTileIds,
    requestTileIds,
    offerJailCards,
    requestJailCards,
  } = proposal;

  if (fromId === toId) return false;
  const from = state.players[fromId];
  const to = state.players[toId];
  if (from.bankrupt || to.bankrupt) return false;

  if (!Number.isInteger(offerCash) || offerCash < 0 || offerCash > from.cash) return false;
  if (!Number.isInteger(requestCash) || requestCash < 0 || requestCash > to.cash) return false;
  if (!Number.isInteger(offerJailCards) || offerJailCards < 0 || offerJailCards > from.jailCards.length) {
    return false;
  }
  if (!Number.isInteger(requestJailCards) || requestJailCards < 0 || requestJailCards > to.jailCards.length) {
    return false;
  }

  if (hasDuplicateNumbers(offerTileIds) || hasDuplicateNumbers(requestTileIds)) return false;
  for (const tileId of offerTileIds) {
    if (!canTradeTile(state, fromId, tileId).allowed) return false;
  }
  for (const tileId of requestTileIds) {
    if (!canTradeTile(state, toId, tileId).allowed) return false;
  }

  const totalItems =
    offerCash +
    requestCash +
    offerTileIds.length +
    requestTileIds.length +
    offerJailCards +
    requestJailCards;
  return totalItems > 0;
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'START_GAME':
      return createNewGameState(action.config, action.rng);

    case 'RESET_TO_SETUP':
      return createInitialSetupState();

    case 'HYDRATE_STATE':
      return action.state;

    case 'ROLL_DICE': {
      const playerId = state.currentPlayerId;
      const player = state.players[playerId];
      if (state.phase !== 'AWAIT_ROLL' || player.inJail) return state;

      const dice = rollDicePair(action.dice);
      const isDouble = dice[0] === dice[1];
      const total = dice[0] + dice[1];

      let next: GameState = {
        ...state,
        dice,
        rollSeq: state.rollSeq + 1,
      };
      next = addLog(next, `${player.name} đổ được ${dice[0]} + ${dice[1]} = ${total}${isDouble ? ' (Đôi!)' : ''}.`);

      if (isDouble && state.consecutiveDoubles >= 2) {
        return sendToJail(next, playerId, 'Đổ xúc xắc đôi 3 lần liên tiếp — vào Tù ngay!');
      }

      next = {
        ...next,
        consecutiveDoubles: isDouble ? state.consecutiveDoubles + 1 : 0,
        canRollAgain: isDouble,
      };
      return movePlayerForwardSteps(next, playerId, total, total);
    }

    case 'JAIL_PAY_FINE': {
      const playerId = state.currentPlayerId;
      const player = state.players[playerId];
      if (state.phase !== 'JAIL_DECISION' || !player.inJail || player.cash < 50) return state;

      let next = adjustPlayerCash(state, playerId, -50, 'Trả tiền phạt ra tù');
      next = updatePlayer(next, playerId, { inJail: false, jailTurns: 0 });
      next = { ...next, phase: 'AWAIT_ROLL' };
      next = addLog(next, `${player.name} trả $50 để ra tù.`);
      return next;
    }

    case 'JAIL_USE_CARD': {
      const playerId = state.currentPlayerId;
      const player = state.players[playerId];
      if (state.phase !== 'JAIL_DECISION' || !player.inJail || player.jailCards.length === 0) {
        return state;
      }

      const [usedDeck, ...remainingCards] = player.jailCards;
      let next = updatePlayer(state, playerId, {
        inJail: false,
        jailTurns: 0,
        jailCards: remainingCards,
      });
      next = returnJailCardToDeck(next, usedDeck);
      next = { ...next, phase: 'AWAIT_ROLL' };
      next = addLog(next, `${player.name} sử dụng Thẻ Ra Tù Miễn Phí.`);
      return next;
    }

    case 'JAIL_ROLL_DOUBLES': {
      const playerId = state.currentPlayerId;
      const player = state.players[playerId];
      if (state.phase !== 'JAIL_DECISION' || !player.inJail) return state;

      const dice = rollDicePair(action.dice);
      const isDouble = dice[0] === dice[1];
      const total = dice[0] + dice[1];

      let next: GameState = {
        ...state,
        dice,
        rollSeq: state.rollSeq + 1,
        consecutiveDoubles: 0,
        canRollAgain: false,
      };

      if (isDouble) {
        next = updatePlayer(next, playerId, { inJail: false, jailTurns: 0 });
        next = addLog(next, `${player.name} đổ được đôi (${dice[0]}-${dice[1]}) và ra tù!`);
        return movePlayerForwardSteps(next, playerId, total, total);
      }

      if (player.jailTurns < 2) {
        const nextTurns = player.jailTurns + 1;
        next = updatePlayer(next, playerId, { jailTurns: nextTurns });
        next = { ...next, phase: 'AWAIT_END_TURN' };
        next = addLog(
          next,
          `${player.name} đổ được ${dice[0]}-${dice[1]} (không đôi), ở lại tù (${nextTurns}/3).`,
        );
        return next;
      }

      // 3rd failed doubles attempt: leave jail, pay $50 (or DEBT_RESOLUTION with pendingMoveSteps), and move!
      next = updatePlayer(next, playerId, { inJail: false, jailTurns: 0 });
      if (next.players[playerId].cash >= 50) {
        next = adjustPlayerCash(next, playerId, -50, 'Phạt ra tù (lượt 3)');
        next = addLog(
          next,
          `${player.name} hết 3 lượt tù, trả $50 và di chuyển ${total} bước (${dice[0]}-${dice[1]}).`,
        );
        return movePlayerForwardSteps(next, playerId, total, total);
      }

      return chargePlayer(
        next,
        playerId,
        'bank',
        50,
        'Phạt ra tù (lượt 3)',
        'AWAIT_END_TURN',
        total,
      );
    }

    case 'BUY_PROPERTY': {
      if (state.phase !== 'AWAIT_BUY_DECISION' || state.activeTileId === null) return state;
      const tileId = state.activeTileId;
      const tile = getTileById(tileId);
      const prop = state.properties[tileId];
      const playerId = state.currentPlayerId;
      const player = state.players[playerId];
      if (!prop || prop.owner !== null || tile.price === undefined || player.cash < tile.price) {
        return state;
      }

      let next = adjustPlayerCash(state, playerId, -tile.price, `Mua ${tile.name}`);
      next = updateProperty(next, tileId, { owner: playerId });
      next = { ...next, activeTileId: null };
      next = { ...next, phase: getPostResolutionPhase(next) };
      next = addLog(next, `${player.name} mua ${tile.name} với giá $${tile.price}.`);
      return next;
    }

    case 'SKIP_BUY': {
      if (state.phase !== 'AWAIT_BUY_DECISION' || state.activeTileId === null) return state;
      const tile = getTileById(state.activeTileId);
      const player = state.players[state.currentPlayerId];
      let next: GameState = { ...state, activeTileId: null };
      next = { ...next, phase: getPostResolutionPhase(next) };
      next = addLog(next, `${player.name} bỏ qua không mua ${tile.name}.`);
      return next;
    }

    case 'APPLY_ACTIVE_CARD':
      return applyActiveCard(state);

    case 'ROLL_UTILITY_CARD_DICE': {
      if (state.phase !== 'AWAIT_UTILITY_CARD_ROLL' || state.activeTileId === null) return state;
      const tileId = state.activeTileId;
      const tile = getTileById(tileId);
      const prop = state.properties[tileId];
      if (!prop || !prop.owner) return state;

      const dice = rollDicePair(action.dice);
      const total = dice[0] + dice[1];
      const rent = computeRent(state, tileId, total, { forceUtility10x: true });
      const postPhase = getPostResolutionPhase(state);

      let next: GameState = {
        ...state,
        dice,
        rollSeq: state.rollSeq + 1,
        activeTileId: null,
      };
      next = addLog(
        next,
        `${next.players[state.currentPlayerId].name} đổ ${dice[0]} + ${dice[1]} = ${total} (10× = $${rent}) cho ${tile.name}.`,
      );
      return chargePlayer(
        next,
        state.currentPlayerId,
        prop.owner,
        rent,
        `Tiền thuê 10× tại ${tile.name}`,
        postPhase,
      );
    }

    case 'CHOOSE_INCOME_TAX': {
      if (state.phase !== 'TAX_CHOICE') return state;
      const playerId = state.currentPlayerId;
      const amount =
        action.mode === 'percent10' ? computeIncomeTax10Percent(state, playerId) : 200;
      const label = action.mode === 'percent10' ? 'Thuế thu nhập (10%)' : 'Thuế thu nhập ($200)';
      const postPhase = getPostResolutionPhase(state);
      return chargePlayer(
        { ...state, activeTileId: null },
        playerId,
        'bank',
        amount,
        label,
        postPhase,
      );
    }

    case 'BUILD_HOUSE': {
      const check = canBuildOnTile(state, action.playerId, action.tileId);
      if (!check.allowed) return state;

      const tile = getTileById(action.tileId);
      const prop = state.properties[action.tileId];
      const cost = tile.houseCost!;
      const upgradingToHotel = prop.houses === 4;

      let next = adjustPlayerCash(state, action.playerId, -cost, `Xây nhà tại ${tile.name}`);
      next = updateProperty(next, action.tileId, {
        houses: (prop.houses + 1) as 1 | 2 | 3 | 4 | 5,
      });
      next = {
        ...next,
        bankHouses: upgradingToHotel ? next.bankHouses + 4 : next.bankHouses - 1,
        bankHotels: upgradingToHotel ? next.bankHotels - 1 : next.bankHotels,
      };
      next = addLog(
        next,
        upgradingToHotel
          ? `${next.players[action.playerId].name} nâng cấp Khách sạn tại ${tile.name}.`
          : `${next.players[action.playerId].name} xây nhà cấp ${prop.houses + 1} tại ${tile.name}.`,
      );
      return next;
    }

    case 'SELL_HOUSE': {
      const check = canSellOnTile(state, action.playerId, action.tileId);
      if (!check.allowed || check.refund === undefined || check.targetHouses === undefined) {
        return state;
      }

      const tile = getTileById(action.tileId);
      const prop = state.properties[action.tileId];
      const sellingHotel = prop.houses === 5;
      const targetHouses = sellingHotel ? getSellHotelTargetLevel(state) : check.targetHouses;

      let next = adjustPlayerCash(state, action.playerId, check.refund, `Bán nhà tại ${tile.name}`);
      next = updateProperty(next, action.tileId, { houses: targetHouses });
      next = {
        ...next,
        bankHouses: sellingHotel ? next.bankHouses - targetHouses : next.bankHouses + 1,
        bankHotels: sellingHotel ? next.bankHotels + 1 : next.bankHotels,
      };
      next = addLog(
        next,
        sellingHotel
          ? `${next.players[action.playerId].name} bán Khách sạn tại ${tile.name} (về ${targetHouses} nhà, thu $${check.refund}).`
          : `${next.players[action.playerId].name} bán 1 nhà tại ${tile.name} (thu $${check.refund}).`,
      );
      return next;
    }

    case 'MORTGAGE_PROPERTY': {
      const check = canMortgageTile(state, action.playerId, action.tileId);
      if (!check.allowed || check.value === undefined) return state;

      const tile = getTileById(action.tileId);
      let next = adjustPlayerCash(
        state,
        action.playerId,
        check.value,
        `Thế chấp ${tile.name}`,
      );
      next = updateProperty(next, action.tileId, { mortgaged: true });
      next = addLog(
        next,
        `${next.players[action.playerId].name} thế chấp ${tile.name} (nhận $${check.value}).`,
      );
      return next;
    }

    case 'UNMORTGAGE_PROPERTY': {
      const check = canUnmortgageTile(state, action.playerId, action.tileId);
      if (!check.allowed || check.cost === undefined) return state;

      const tile = getTileById(action.tileId);
      let next = adjustPlayerCash(state, action.playerId, -check.cost, `Chuộc ${tile.name}`);
      next = updateProperty(next, action.tileId, { mortgaged: false });
      next = addLog(
        next,
        `${next.players[action.playerId].name} chuộc ${tile.name} (trả $${check.cost}).`,
      );
      return next;
    }

    case 'OPEN_TRADE': {
      if (!MANAGEMENT_PHASES.has(state.phase)) return state;
      const { fromId } = action;
      if (state.players[fromId].bankrupt) return state;
      if (state.phase === 'DEBT_RESOLUTION' && state.pendingDebt?.debtorId !== fromId) return state;

      return {
        ...state,
        phase: 'TRADE_COMPOSE',
        trade: {
          fromId,
          toId: getOpponentId(fromId),
          offerCash: 0,
          requestCash: 0,
          offerTileIds: [],
          requestTileIds: [],
          offerJailCards: 0,
          requestJailCards: 0,
          returnPhase: state.phase,
        },
      };
    }

    case 'CANCEL_TRADE': {
      if (
        (state.phase !== 'TRADE_COMPOSE' && state.phase !== 'TRADE_REVIEW') ||
        !state.trade
      ) {
        return state;
      }
      return {
        ...state,
        phase: state.trade.returnPhase,
        trade: null,
      };
    }

    case 'SUBMIT_TRADE': {
      if (state.phase !== 'TRADE_COMPOSE' || !state.trade) return state;
      if (!isValidTrade(state, action.proposal)) return state;

      const nextTrade = {
        ...action.proposal,
        returnPhase: state.trade.returnPhase,
      };
      let next: GameState = {
        ...state,
        phase: 'TRADE_REVIEW',
        trade: nextTrade,
      };
      next = addLog(
        next,
        `${next.players[nextTrade.fromId].name} gửi đề nghị giao dịch cho ${next.players[nextTrade.toId].name}.`,
      );
      return next;
    }

    case 'RESPOND_TRADE': {
      if (state.phase !== 'TRADE_REVIEW' || !state.trade) return state;
      const trade = state.trade;
      if (!action.accept) {
        let next: GameState = {
          ...state,
          phase: trade.returnPhase,
          trade: null,
        };
        next = addLog(next, `${next.players[trade.toId].name} từ chối giao dịch.`);
        return next;
      }

      if (!isValidTrade(state, trade)) {
        return {
          ...state,
          phase: trade.returnPhase,
          trade: null,
        };
      }

      let next = state;
      if (trade.offerCash > 0) {
        next = adjustPlayerCash(next, trade.fromId, -trade.offerCash, 'Giao dịch');
        next = adjustPlayerCash(next, trade.toId, trade.offerCash, 'Giao dịch');
      }
      if (trade.requestCash > 0) {
        next = adjustPlayerCash(next, trade.toId, -trade.requestCash, 'Giao dịch');
        next = adjustPlayerCash(next, trade.fromId, trade.requestCash, 'Giao dịch');
      }

      for (const tileId of trade.offerTileIds) {
        next = updateProperty(next, tileId, { owner: trade.toId });
      }
      for (const tileId of trade.requestTileIds) {
        next = updateProperty(next, tileId, { owner: trade.fromId });
      }

      if (trade.offerJailCards > 0 || trade.requestJailCards > 0) {
        const fromOffered = next.players[trade.fromId].jailCards.slice(0, trade.offerJailCards);
        const fromKept = next.players[trade.fromId].jailCards.slice(trade.offerJailCards);
        const toOffered = next.players[trade.toId].jailCards.slice(0, trade.requestJailCards);
        const toKept = next.players[trade.toId].jailCards.slice(trade.requestJailCards);

        next = updatePlayer(next, trade.fromId, { jailCards: [...fromKept, ...toOffered] });
        next = updatePlayer(next, trade.toId, { jailCards: [...toKept, ...fromOffered] });
      }

      next = {
        ...next,
        phase: trade.returnPhase,
        trade: null,
      };
      next = addLog(next, `${next.players[trade.toId].name} đã chấp nhận giao dịch!`);
      return next;
    }

    case 'PAY_DEBT':
      return applyPayDebt(state);

    case 'DECLARE_BANKRUPTCY':
      return applyDeclareBankruptcy(state, action.playerId);

    case 'END_TURN': {
      if (state.phase !== 'AWAIT_END_TURN') return state;
      const nextPlayerId = getOpponentId(state.currentPlayerId);
      const nextPlayer = state.players[nextPlayerId];
      let next: GameState = {
        ...state,
        currentPlayerId: nextPlayerId,
        turn: state.turn + 1,
        consecutiveDoubles: 0,
        canRollAgain: false,
        activeCard: null,
        activeTileId: null,
        phase: nextPlayer.inJail ? 'JAIL_DECISION' : 'AWAIT_ROLL',
      };
      next = addLog(next, `Đến lượt ${nextPlayer.name} (Lượt ${next.turn}).`);
      return next;
    }
  }
}
