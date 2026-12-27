import { getTileById } from '../data/boardData';
import type {
  CardDeck,
  CashEvent,
  GamePhase,
  GameState,
  PlayerId,
  PlayerState,
  PropertyOwnership,
} from '../types/game';
import { computeIncomeTax10Percent, computeRent, getOpponentId, getOwnedTileIds } from './selectors';

const MAX_LOGS = 30;
const MAX_CASH_EVENTS = 20;
const BOARD_SIZE = 40;

export function updatePlayer(
  state: GameState,
  playerId: PlayerId,
  patch: Partial<PlayerState>,
): GameState {
  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: {
        ...state.players[playerId],
        ...patch,
      },
    },
  };
}

export function updateProperty(
  state: GameState,
  tileId: number,
  patch: Partial<PropertyOwnership>,
): GameState {
  return {
    ...state,
    properties: {
      ...state.properties,
      [tileId]: {
        ...state.properties[tileId],
        ...patch,
      },
    },
  };
}

export function addLog(state: GameState, text: string): GameState {
  const id = state.nextEventId;
  const logs = [...state.logs, { id, turn: state.turn, text }].slice(-MAX_LOGS);
  return {
    ...state,
    logs,
    nextEventId: id + 1,
  };
}

export interface CashEventMeta {
  tileId?: number;
  trigger?: CashEvent['trigger'];
}

export function recordCashEvent(
  state: GameState,
  playerId: PlayerId,
  delta: number,
  label: string,
  meta?: CashEventMeta,
): GameState {
  const id = state.nextEventId;
  const event: CashEvent = {
    id,
    playerId,
    delta,
    label,
    ...(meta?.tileId !== undefined ? { tileId: meta.tileId } : {}),
    ...(meta?.trigger ? { trigger: meta.trigger } : {}),
  };
  const cashEvents = [...state.cashEvents, event].slice(-MAX_CASH_EVENTS);
  return {
    ...state,
    cashEvents,
    nextEventId: id + 1,
  };
}

export function adjustPlayerCash(
  state: GameState,
  playerId: PlayerId,
  delta: number,
  label: string,
  meta?: CashEventMeta,
): GameState {
  if (delta === 0) return state;
  const player = state.players[playerId];
  let next = updatePlayer(state, playerId, { cash: player.cash + delta });
  next = recordCashEvent(next, playerId, delta, label, meta);
  return next;
}

export function rollDicePair(
  provided?: [number, number],
  rng: () => number = Math.random,
): [number, number] {
  if (provided) {
    return [provided[0], provided[1]];
  }
  const d1 = Math.floor(rng() * 6) + 1;
  const d2 = Math.floor(rng() * 6) + 1;
  return [d1, d2];
}

export function getPostResolutionPhase(state: GameState): GamePhase {
  const current = state.players[state.currentPlayerId];
  return state.canRollAgain && !current.inJail ? 'AWAIT_ROLL' : 'AWAIT_END_TURN';
}

export function buildMovementPath(
  from: number,
  to: number,
  direction: 'forward' | 'backward',
): { path: number[]; passedGo: boolean } {
  const path: number[] = [];
  let passedGo = false;
  let cursor = from;
  const stepDelta = direction === 'forward' ? 1 : -1;

  for (let i = 0; i < BOARD_SIZE; i += 1) {
    cursor = (cursor + stepDelta + BOARD_SIZE) % BOARD_SIZE;
    path.push(cursor);
    if (direction === 'forward' && cursor === 0) {
      passedGo = true;
    }
    if (cursor === to) break;
  }

  return { path, passedGo };
}

export function buildStepPath(
  from: number,
  steps: number,
  direction: 'forward' | 'backward',
): { to: number; path: number[]; passedGo: boolean } {
  const path: number[] = [];
  let passedGo = false;
  let cursor = from;
  const stepDelta = direction === 'forward' ? 1 : -1;

  for (let i = 0; i < steps; i += 1) {
    cursor = (cursor + stepDelta + BOARD_SIZE) % BOARD_SIZE;
    path.push(cursor);
    if (direction === 'forward' && cursor === 0) {
      passedGo = true;
    }
  }

  return { to: cursor, path, passedGo };
}

export function returnJailCardToDeck(state: GameState, deck: CardDeck): GameState {
  if (deck === 'chance') {
    return { ...state, chanceDeck: [...state.chanceDeck, 8] };
  }
  return { ...state, communityDeck: [...state.communityDeck, 5] };
}

export function chargePlayer(
  state: GameState,
  debtorId: PlayerId,
  creditorId: PlayerId | 'bank',
  amount: number,
  reason: string,
  returnPhase: GamePhase,
  pendingMoveSteps?: number,
  meta?: CashEventMeta,
): GameState {
  if (amount <= 0) {
    return { ...state, phase: returnPhase };
  }

  const debtor = state.players[debtorId];
  if (debtor.cash >= amount) {
    let next = adjustPlayerCash(state, debtorId, -amount, reason, meta);
    if (creditorId !== 'bank') {
      next = adjustPlayerCash(next, creditorId, amount, reason, meta);
      next = addLog(
        next,
        `${debtor.name} trả $${amount} cho ${next.players[creditorId].name} (${reason}).`,
      );
    } else {
      next = addLog(next, `${debtor.name} trả $${amount} cho Ngân hàng (${reason}).`);
    }
    return { ...next, phase: returnPhase, pendingDebt: null };
  }

  let next: GameState = {
    ...state,
    phase: 'DEBT_RESOLUTION',
    pendingDebt: {
      debtorId,
      creditorId,
      amount,
      reason,
      returnPhase,
      ...(pendingMoveSteps !== undefined ? { pendingMoveSteps } : {}),
    },
  };
  next = addLog(
    next,
    `${debtor.name} không đủ $${amount} để trả (${reason}) — cần thanh lý hoặc tuyên bố phá sản.`,
  );
  return next;
}

export function sendToJail(
  state: GameState,
  playerId: PlayerId,
  reason: string,
  options?: { preserveWalkPath?: number[] },
): GameState {
  const player = state.players[playerId];
  const nextSeq = (state.lastMovement?.seq ?? 0) + 1;
  const preserveWalkPath = options?.preserveWalkPath;
  const lastMovement =
    preserveWalkPath && preserveWalkPath.length > 0
      ? {
          seq: nextSeq,
          playerId,
          path: preserveWalkPath,
          thenJail: true,
        }
      : {
          seq: nextSeq,
          playerId,
          path: [10],
          instant: true,
        };
  let next = updatePlayer(state, playerId, {
    position: 10,
    inJail: true,
    jailTurns: 0,
  });
  next = {
    ...next,
    consecutiveDoubles: 0,
    canRollAgain: false,
    activeCard: null,
    activeTileId: null,
    lastMovement,
    phase: 'AWAIT_END_TURN',
  };
  next = addLog(next, `${player.name}: ${reason}`);
  return next;
}

export function resolveLanding(
  state: GameState,
  playerId: PlayerId,
  tileId: number,
  diceTotal: number,
  options?: { doubleStation?: boolean; utilityCardRoll?: boolean },
): GameState {
  const tile = getTileById(tileId);
  const player = state.players[playerId];
  const postPhase = getPostResolutionPhase(state);

  switch (tile.type) {
    case 'go': {
      const next = addLog(state, `${player.name} dừng tại ô ${tile.name}.`);
      return { ...next, phase: postPhase, activeTileId: null };
    }
    case 'free_parking':
    case 'jail': {
      const label = tile.type === 'jail' ? 'thăm tù' : 'nghỉ tại bãi đậu xe miễn phí';
      const next = addLog(state, `${player.name} ${label}.`);
      return { ...next, phase: postPhase, activeTileId: null };
    }
    case 'go_to_jail': {
      const preserveWalkPath =
        state.lastMovement &&
        state.lastMovement.playerId === playerId &&
        !state.lastMovement.instant &&
        state.lastMovement.path.length > 0
          ? state.lastMovement.path
          : undefined;
      return sendToJail(state, playerId, 'Vào Tù ngay lập tức! Không nhận $200.', {
        preserveWalkPath,
      });
    }
    case 'chance':
    case 'community': {
      const isChance = tile.type === 'chance';
      const deckKey = isChance ? 'chanceDeck' : 'communityDeck';
      const deckList = state[deckKey];
      if (deckList.length === 0) {
        const next = addLog(state, `${player.name} rút thẻ nhưng chồng bài trống.`);
        return { ...next, phase: postPhase, activeTileId: null };
      }
      const cardId = deckList[0];
      const nextDeck = deckList.slice(1);
      let next: GameState = {
        ...state,
        [deckKey]: nextDeck,
        activeCard: { deck: tile.type, cardId },
        activeTileId: tileId,
        phase: 'CARD_DISPLAY',
      };
      const deckName = isChance ? 'CƠ HỘI' : 'KHÍ VẬN';
      next = addLog(next, `${player.name} rút thẻ ${deckName}.`);
      return next;
    }
    case 'tax': {
      if (tile.taxType === 'income') {
        const tenPercent = computeIncomeTax10Percent(state, playerId);
        const amount = Math.min(200, tenPercent);
        const label = tenPercent <= 200 ? 'Thuế thu nhập (10%)' : 'Thuế thu nhập ($200)';
        return chargePlayer(
          { ...state, activeTileId: null },
          playerId,
          'bank',
          amount,
          label,
          postPhase,
          undefined,
          { tileId, trigger: 'landing' },
        );
      }
      return chargePlayer(
        { ...state, activeTileId: null },
        playerId,
        'bank',
        100,
        'Thuế đặc biệt',
        postPhase,
        undefined,
        { tileId, trigger: 'landing' },
      );
    }
    case 'property':
    case 'station':
    case 'utility': {
      const prop = state.properties[tileId];
      if (!prop || prop.owner === null) {
        const next = addLog(state, `${player.name} dừng tại ${tile.name} (chưa có chủ).`);
        return { ...next, phase: 'AWAIT_BUY_DECISION', activeTileId: tileId };
      }
      if (prop.owner === playerId) {
        if (tile.type === 'property' && prop.houses < 5) {
          const next = addLog(
            state,
            `${player.name} dừng tại đất của mình (${tile.name}) — có thể xây nhà.`,
          );
          return { ...next, phase: 'AWAIT_BUILD_DECISION', activeTileId: tileId };
        }
        const next = addLog(state, `${player.name} dừng tại tài sản của mình (${tile.name}).`);
        return { ...next, phase: postPhase, activeTileId: null };
      }
      if (tile.type === 'utility' && options?.utilityCardRoll) {
        const next = addLog(
          state,
          `${player.name} phải đổ xúc xắc để trả 10× tiền thuê cho ${tile.name}.`,
        );
        return { ...next, phase: 'AWAIT_UTILITY_CARD_ROLL', activeTileId: tileId };
      }
      const rent = computeRent(state, tileId, diceTotal, {
        doubleStation: options?.doubleStation,
      });
      const reason = options?.doubleStation
        ? `Tiền thuê 2× tại ${tile.name}`
        : `Tiền thuê tại ${tile.name}`;
      return chargePlayer(
        { ...state, activeTileId: null },
        playerId,
        prop.owner,
        rent,
        reason,
        postPhase,
        undefined,
        { tileId, trigger: 'landing' },
      );
    }
  }
}

export function movePlayerForwardSteps(
  state: GameState,
  playerId: PlayerId,
  steps: number,
  diceTotal: number,
  options?: { doubleStation?: boolean; utilityCardRoll?: boolean },
): GameState {
  const player = state.players[playerId];
  const { to, path, passedGo } = buildStepPath(player.position, steps, 'forward');
  const nextSeq = (state.lastMovement?.seq ?? 0) + 1;
  let next = updatePlayer(state, playerId, { position: to });
  next = {
    ...next,
    lastMovement: { seq: nextSeq, playerId, path },
  };
  if (passedGo) {
    next = adjustPlayerCash(next, playerId, 200, 'Qua ô BẮT ĐẦU', {
      tileId: 0,
      trigger: 'pass_go',
    });
    next = addLog(next, `${player.name} đi qua ô BẮT ĐẦU — nhận $200.`);
  }
  return resolveLanding(next, playerId, to, diceTotal, options);
}

export function movePlayerBackwardSteps(
  state: GameState,
  playerId: PlayerId,
  steps: number,
  diceTotal: number,
): GameState {
  const player = state.players[playerId];
  const { to, path } = buildStepPath(player.position, steps, 'backward');
  const nextSeq = (state.lastMovement?.seq ?? 0) + 1;
  let next = updatePlayer(state, playerId, { position: to });
  next = {
    ...next,
    lastMovement: { seq: nextSeq, playerId, path },
  };
  next = addLog(next, `${player.name} lùi lại ${steps} bước tới ${getTileById(to).name}.`);
  return resolveLanding(next, playerId, to, diceTotal);
}

export function movePlayerToTile(
  state: GameState,
  playerId: PlayerId,
  targetTileId: number,
  collectGoIfPassed: boolean,
  diceTotal: number,
  options?: { doubleStation?: boolean; utilityCardRoll?: boolean },
): GameState {
  const player = state.players[playerId];
  const { path, passedGo } = buildMovementPath(player.position, targetTileId, 'forward');
  const nextSeq = (state.lastMovement?.seq ?? 0) + 1;
  let next = updatePlayer(state, playerId, { position: targetTileId });
  next = {
    ...next,
    lastMovement: { seq: nextSeq, playerId, path },
  };
  if (collectGoIfPassed && passedGo) {
    next = adjustPlayerCash(next, playerId, 200, 'Qua ô BẮT ĐẦU', {
      tileId: 0,
      trigger: 'pass_go',
    });
    next = addLog(next, `${player.name} đi qua ô BẮT ĐẦU — nhận $200.`);
  }
  return resolveLanding(next, playerId, targetTileId, diceTotal, options);
}

export function applyPayDebt(state: GameState): GameState {
  if (state.phase !== 'DEBT_RESOLUTION' || !state.pendingDebt) {
    return state;
  }
  const debt = state.pendingDebt;
  const debtor = state.players[debt.debtorId];
  if (debtor.cash < debt.amount) {
    return state;
  }

  let next = adjustPlayerCash(state, debt.debtorId, -debt.amount, debt.reason);
  if (debt.creditorId !== 'bank') {
    next = adjustPlayerCash(next, debt.creditorId, debt.amount, debt.reason);
    next = addLog(
      next,
      `${debtor.name} đã thanh toán $${debt.amount} cho ${next.players[debt.creditorId].name} (${debt.reason}).`,
    );
  } else {
    next = addLog(
      next,
      `${debtor.name} đã thanh toán $${debt.amount} cho Ngân hàng (${debt.reason}).`,
    );
  }

  next = { ...next, pendingDebt: null };

  if (debt.pendingMoveSteps !== undefined) {
    next = { ...next, canRollAgain: false };
    return movePlayerForwardSteps(next, debt.debtorId, debt.pendingMoveSteps, debt.pendingMoveSteps);
  }

  return { ...next, phase: debt.returnPhase };
}

export function applyDeclareBankruptcy(state: GameState, playerId: PlayerId): GameState {
  if (state.phase === 'GAME_OVER' || state.players[playerId].bankrupt) {
    return state;
  }

  const opponentId = getOpponentId(playerId);
  const creditorId: PlayerId | 'bank' =
    state.phase === 'DEBT_RESOLUTION' && state.pendingDebt?.debtorId === playerId
      ? state.pendingDebt.creditorId
      : 'bank';

  const ownedTileIds = getOwnedTileIds(state, playerId);
  const player = state.players[playerId];
  let next = state;
  const nextProperties: Record<number, PropertyOwnership> = { ...next.properties };

  if (creditorId !== 'bank') {
    let liquidatedCash = Math.max(0, player.cash);
    for (const tileId of ownedTileIds) {
      const tile = getTileById(tileId);
      const prop = nextProperties[tileId];
      if (!prop) continue;
      if (prop.houses > 0 && tile.houseCost !== undefined) {
        liquidatedCash += Math.floor((prop.houses * tile.houseCost) / 2);
      }
      nextProperties[tileId] = {
        owner: creditorId,
        houses: 0,
      };
    }

    next = {
      ...next,
      properties: nextProperties,
    };

    if (liquidatedCash > 0) {
      next = adjustPlayerCash(next, creditorId, liquidatedCash, 'Tài sản phá sản từ đối thủ');
    }

    const transferredCards = [...player.jailCards];
    next = updatePlayer(next, creditorId, {
      jailCards: [...next.players[creditorId].jailCards, ...transferredCards],
    });
  } else {
    for (const tileId of ownedTileIds) {
      const prop = nextProperties[tileId];
      if (!prop) continue;
      nextProperties[tileId] = {
        owner: null,
        houses: 0,
      };
    }

    next = {
      ...next,
      properties: nextProperties,
    };

    for (const deck of player.jailCards) {
      next = returnJailCardToDeck(next, deck);
    }
  }

  next = updatePlayer(next, playerId, {
    cash: 0,
    jailCards: [],
    bankrupt: true,
  });

  next = {
    ...next,
    activeCard: null,
    activeTileId: null,
    trade: null,
    pendingDebt: null,
    canRollAgain: false,
    winnerId: opponentId,
    phase: 'GAME_OVER',
  };

  next = addLog(
    next,
    `${player.name} đã phá sản! ${next.players[opponentId].name} giành chiến thắng!`,
  );
  return next;
}
