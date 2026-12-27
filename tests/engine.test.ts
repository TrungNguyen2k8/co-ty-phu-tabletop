import { describe, expect, it } from 'vitest';
import { PURCHASABLE_TILE_IDS, getTileById } from '../src/data/boardData';
import { createInitialSetupState, createNewGameState, gameReducer } from '../src/engine/gameEngine';
import {
  canBuildOnCurrentTile,
  canSellHouseOnTile,
  canSellProperty,
  canTradeTile,
  computeIncomeTax10Percent,
  computeMaxLiquidatableCash,
  computeNetWorth,
  computeRent,
} from '../src/engine/selectors';
import type { GameState, SetupConfig } from '../src/types/game';

const DEFAULT_CONFIG: SetupConfig = {
  startingCash: 1500,
  p1: { name: 'An', tokenId: 'car', color: '#E53935' },
  p2: { name: 'Bình', tokenId: 'hat', color: '#1E88E5' },
};

function createTestState(overrides?: Partial<GameState>): GameState {
  const base = createNewGameState(DEFAULT_CONFIG, () => 0.1);
  return {
    ...base,
    ...overrides,
  };
}

function setPlayer(
  state: GameState,
  playerId: 'p1' | 'p2',
  patch: Partial<GameState['players']['p1']>,
): GameState {
  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: { ...state.players[playerId], ...patch },
    },
  };
}

function setProp(
  state: GameState,
  tileId: number,
  patch: Partial<GameState['properties'][number]>,
): GameState {
  return {
    ...state,
    properties: {
      ...state.properties,
      [tileId]: { ...state.properties[tileId], ...patch },
    },
  };
}

describe('setup and turn progression', () => {
  it('initializes setup state and starts a new game with 16-card decks and no bank house/hotel caps', () => {
    const setup = createInitialSetupState();
    expect(setup.phase).toBe('SETUP');
    expect('bankHouses' in setup).toBe(false);
    expect('bankHotels' in setup).toBe(false);

    const started = gameReducer(setup, {
      type: 'START_GAME',
      config: { ...DEFAULT_CONFIG, startingCash: 2000 },
      rng: () => 0.25,
    });
    expect(started.phase).toBe('AWAIT_ROLL');
    expect(started.players.p1.cash).toBe(2000);
    expect(started.players.p2.cash).toBe(2000);
    expect(started.chanceDeck).toHaveLength(16);
    expect(started.communityDeck).toHaveLength(16);
    expect(started.logs).toHaveLength(1);
    expect(started.properties[1]).toEqual({ owner: null, houses: 0 });
  });

  it('supports RESET_TO_SETUP and HYDRATE_STATE', () => {
    const active = createTestState();
    const reset = gameReducer(active, { type: 'RESET_TO_SETUP' });
    expect(reset.phase).toBe('SETUP');

    const hydrated = gameReducer(reset, { type: 'HYDRATE_STATE', state: active });
    expect(hydrated).toEqual(active);
  });

  it('grants +$200 when passing GO and when landing directly on GO', () => {
    let s = setPlayer(createTestState(), 'p1', { position: 38, cash: 1000 });
    s = gameReducer(s, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 1 (Tân Kỳ Tân Quý)
    expect(s.players.p1.position).toBe(1);
    expect(s.players.p1.cash).toBe(1200);
    expect(s.lastMovement?.path).toEqual([39, 0, 1]);

    let s2 = setPlayer(createTestState(), 'p1', { position: 35, cash: 1000 });
    s2 = gameReducer(s2, { type: 'ROLL_DICE', dice: [2, 3] }); // lands on 0 (GO)
    expect(s2.players.p1.position).toBe(0);
    expect(s2.players.p1.cash).toBe(1200);
    expect(s2.phase).toBe('AWAIT_END_TURN');
  });

  it('allows extra roll on doubles and sends player to Jail on 3rd consecutive double without +$200 (even with buy/build/card in between)', () => {
    // Scenario 1: buy on roll 1 & roll 2, 3rd double -> Jail
    let s = setPlayer(createTestState(), 'p1', { position: 0, cash: 1000 });
    s = gameReducer(s, { type: 'ROLL_DICE', dice: [3, 3] }); // lands on 6 (light_blue unowned)
    expect(s.consecutiveDoubles).toBe(1);
    expect(s.canRollAgain).toBe(true);
    s = gameReducer(s, { type: 'BUY_PROPERTY' });
    expect(s.phase).toBe('AWAIT_ROLL');

    s = gameReducer(s, { type: 'ROLL_DICE', dice: [4, 4] }); // lands on 14 (teal unowned)
    expect(s.consecutiveDoubles).toBe(2);
    s = gameReducer(s, { type: 'BUY_PROPERTY' });
    expect(s.phase).toBe('AWAIT_ROLL');

    const cashBeforeThird = s.players.p1.cash;
    s = gameReducer(s, { type: 'ROLL_DICE', dice: [6, 6] }); // 3rd double -> Jail!
    expect(s.players.p1.position).toBe(10);
    expect(s.players.p1.inJail).toBe(true);
    expect(s.players.p1.jailTurns).toBe(0);
    expect(s.players.p1.cash).toBe(cashBeforeThird);
    expect(s.consecutiveDoubles).toBe(0);
    expect(s.canRollAgain).toBe(false);
    expect(s.lastMovement?.instant).toBe(true);
    expect(s.phase).toBe('AWAIT_END_TURN');
    expect(s.logs[s.logs.length - 1]?.text).toContain('Nổ đôi 3 lần liên tiếp');

    // Scenario 2: build on roll 1, draw card on roll 2, 3rd double -> Jail
    let s2 = setPlayer(createTestState(), 'p1', { position: 0, cash: 1000 });
    s2 = setProp(s2, 6, { owner: 'p1', houses: 0 });
    s2 = { ...s2, communityDeck: [2] }; // CC #2 gain $200
    s2 = gameReducer(s2, { type: 'ROLL_DICE', dice: [3, 3] }); // lands on own tile 6 -> AWAIT_BUILD_DECISION
    expect(s2.phase).toBe('AWAIT_BUILD_DECISION');
    s2 = gameReducer(s2, { type: 'BUILD_CURRENT_TILE' });
    expect(s2.properties[6].houses).toBe(1);
    expect(s2.phase).toBe('AWAIT_ROLL');

    s2 = gameReducer(s2, { type: 'ROLL_DICE', dice: [5, 5] }); // lands on 16
    s2 = gameReducer(s2, { type: 'SKIP_BUY' });
    // Put player on CC via position 13 -> roll 2+2=4 -> 17
    s2 = setPlayer(s2, 'p1', { position: 13 });
    s2 = { ...s2, consecutiveDoubles: 1 };
    s2 = gameReducer(s2, { type: 'ROLL_DICE', dice: [2, 2] }); // lands on 17 (CC)
    expect(s2.phase).toBe('CARD_DISPLAY');
    s2 = gameReducer(s2, { type: 'APPLY_ACTIVE_CARD' });
    expect(s2.phase).toBe('AWAIT_ROLL');
    expect(s2.consecutiveDoubles).toBe(2);

    const cashBeforeThird2 = s2.players.p1.cash;
    s2 = gameReducer(s2, { type: 'ROLL_DICE', dice: [1, 1] }); // 3rd double -> Jail!
    expect(s2.players.p1.position).toBe(10);
    expect(s2.players.p1.inJail).toBe(true);
    expect(s2.players.p1.cash).toBe(cashBeforeThird2);
    expect(s2.phase).toBe('AWAIT_END_TURN');
  });

  it('switches turn on END_TURN and enters JAIL_DECISION if next player is in jail', () => {
    let s = setPlayer(createTestState({ phase: 'AWAIT_END_TURN' }), 'p2', { inJail: true });
    s = gameReducer(s, { type: 'END_TURN' });
    expect(s.currentPlayerId).toBe('p2');
    expect(s.turn).toBe(2);
    expect(s.phase).toBe('JAIL_DECISION');

    // END_TURN blocked in DEBT_RESOLUTION
    const debtState = createTestState({
      phase: 'DEBT_RESOLUTION',
      pendingDebt: {
        debtorId: 'p1',
        creditorId: 'bank',
        amount: 200,
        reason: 'Test',
        returnPhase: 'AWAIT_END_TURN',
      },
    });
    expect(gameReducer(debtState, { type: 'END_TURN' })).toBe(debtState);
  });

  it('handles Go To Jail tile (30), Income Tax choice (4), and Luxury Tax (38)', () => {
    let sJail = setPlayer(createTestState(), 'p1', { position: 27 });
    sJail = gameReducer(sJail, { type: 'ROLL_DICE', dice: [1, 2] });
    expect(sJail.players.p1.position).toBe(10);
    expect(sJail.players.p1.inJail).toBe(true);
    expect(sJail.phase).toBe('AWAIT_END_TURN');

    let sTax = setPlayer(createTestState(), 'p1', { position: 1, cash: 1000 });
    sTax = setProp(sTax, 1, { owner: 'p1', houses: 0 }); // price 60
    expect(computeIncomeTax10Percent(sTax, 'p1')).toBe(106); // floor((1000 + 60) / 10)
    sTax = gameReducer(sTax, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 4 -> auto-deducts min($200, $106) = $106
    expect(sTax.players.p1.cash).toBe(894);
    expect(sTax.phase).toBe('AWAIT_END_TURN');
    expect(sTax.cashEvents[sTax.cashEvents.length - 1]).toMatchObject({
      playerId: 'p1',
      delta: -106,
      tileId: 4,
      trigger: 'landing',
    });

    // When 10% > $200, auto-deducts $200
    let sTaxRich = setPlayer(createTestState(), 'p1', { position: 1, cash: 2500 });
    expect(computeIncomeTax10Percent(sTaxRich, 'p1')).toBe(250);
    sTaxRich = gameReducer(sTaxRich, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 4 -> min($200, $250) = $200
    expect(sTaxRich.players.p1.cash).toBe(2300);
    expect(sTaxRich.phase).toBe('AWAIT_END_TURN');
    expect(sTaxRich.cashEvents[sTaxRich.cashEvents.length - 1]).toMatchObject({
      playerId: 'p1',
      delta: -200,
      tileId: 4,
      trigger: 'landing',
    });

    let sLux = setPlayer(createTestState(), 'p1', { position: 35, cash: 500 });
    sLux = gameReducer(sLux, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 38
    expect(sLux.players.p1.cash).toBe(400);
    expect(sLux.phase).toBe('AWAIT_END_TURN');
  });
});

describe('rent calculations', () => {
  it('computes base, monopoly ×2, houses 1..4, and hotel rents', () => {
    let s = setProp(createTestState(), 1, { owner: 'p1', houses: 0 });
    expect(computeRent(s, 1, 7)).toBe(2);

    // Monopoly unbuilt -> 2×
    s = setProp(s, 3, { owner: 'p1', houses: 0 });
    expect(computeRent(s, 1, 7)).toBe(4);
    expect(computeRent(s, 3, 7)).toBe(8);

    // Houses 1..4 & hotel
    expect(computeRent(setProp(s, 1, { owner: 'p1', houses: 1 }), 1, 7)).toBe(10);
    expect(computeRent(setProp(s, 1, { owner: 'p1', houses: 2 }), 1, 7)).toBe(30);
    expect(computeRent(setProp(s, 1, { owner: 'p1', houses: 3 }), 1, 7)).toBe(90);
    expect(computeRent(setProp(s, 1, { owner: 'p1', houses: 4 }), 1, 7)).toBe(160);
    expect(computeRent(setProp(s, 1, { owner: 'p1', houses: 5 }), 1, 7)).toBe(250);
  });

  it('computes stations 1..4 and doubleStation, plus utilities 4× / 10×', () => {
    let s = setProp(createTestState(), 5, { owner: 'p2' });
    expect(computeRent(s, 5, 7)).toBe(25);
    expect(computeRent(s, 5, 7, { doubleStation: true })).toBe(50);

    s = setProp(s, 15, { owner: 'p2' });
    expect(computeRent(s, 5, 7)).toBe(50);
    s = setProp(s, 25, { owner: 'p2' });
    expect(computeRent(s, 5, 7)).toBe(100);
    s = setProp(s, 35, { owner: 'p2' });
    expect(computeRent(s, 5, 7)).toBe(200);
    expect(computeRent(s, 5, 7, { doubleStation: true })).toBe(400);

    let su = setProp(createTestState(), 12, { owner: 'p2' });
    expect(computeRent(su, 12, 7)).toBe(28);
    expect(computeRent(su, 12, 7, { forceUtility10x: true })).toBe(70);
    su = setProp(su, 28, { owner: 'p2' });
    expect(computeRent(su, 12, 7)).toBe(70);
  });
});

describe('buy or skip property flow', () => {
  it('enters AWAIT_BUY_DECISION on unowned tile and SKIP_BUY leaves property unowned', () => {
    let s = setPlayer(createTestState(), 'p1', { position: 0, cash: 500 });
    s = gameReducer(s, { type: 'ROLL_DICE', dice: [1, 2] });
    expect(s.phase).toBe('AWAIT_BUY_DECISION');
    expect(s.activeTileId).toBe(3);

    s = gameReducer(s, { type: 'SKIP_BUY' });
    expect(s.phase).toBe('AWAIT_END_TURN');
    expect(s.activeTileId).toBeNull();
    expect(s.properties[3].owner).toBeNull();
    expect(s.players.p1.cash).toBe(500);
    expect(s.logs[s.logs.length - 1]?.text).toContain('bỏ qua');

    let sDouble = setPlayer(createTestState(), 'p1', { position: 0, cash: 500 });
    sDouble = gameReducer(sDouble, { type: 'ROLL_DICE', dice: [3, 3] });
    expect(sDouble.phase).toBe('AWAIT_BUY_DECISION');
    sDouble = gameReducer(sDouble, { type: 'SKIP_BUY' });
    expect(sDouble.phase).toBe('AWAIT_ROLL');
    expect(sDouble.properties[6].owner).toBeNull();

    let sBroke = setPlayer(createTestState(), 'p1', { position: 0, cash: 20 });
    sBroke = gameReducer(sBroke, { type: 'ROLL_DICE', dice: [1, 2] });
    expect(sBroke.phase).toBe('AWAIT_BUY_DECISION');
    sBroke = gameReducer(sBroke, { type: 'SKIP_BUY' });
    expect(sBroke.phase).toBe('AWAIT_END_TURN');
    expect(sBroke.properties[3].owner).toBeNull();
    expect(sBroke.players.p1.cash).toBe(20);
  });
});

describe('build-on-landing, sell house, and sell property rules', () => {
  it('opens AWAIT_BUILD_DECISION on own property without monopoly and upgrades 0->1->2->3->4->5 one level per visit', () => {
    // Only owns tile 1 (not tile 3 — NO monopoly required!)
    let s = setProp(createTestState(), 1, { owner: 'p1', houses: 0 });
    s = setPlayer(s, 'p1', { position: 38, cash: 1000 });

    for (let level = 1; level <= 5; level += 1) {
      s = setPlayer(s, 'p1', { position: 38, phase: undefined } as Partial<GameState['players']['p1']>);
      s = { ...s, phase: 'AWAIT_ROLL', activeTileId: null, canRollAgain: false, consecutiveDoubles: 0 };
      const cashBefore = s.players.p1.cash;
      s = gameReducer(s, { type: 'ROLL_DICE', dice: [1, 2] }); // passes GO (+200), lands on 1
      expect(s.phase).toBe('AWAIT_BUILD_DECISION');
      expect(s.activeTileId).toBe(1);

      const check = canBuildOnCurrentTile(s, 'p1', 1);
      expect(check).toEqual({ allowed: true, cost: 50, nextHouses: level });

      s = gameReducer(s, { type: 'BUILD_CURRENT_TILE' });
      expect(s.properties[1].houses).toBe(level);
      expect(s.players.p1.cash).toBe(cashBefore + 200 - 50);
      expect(s.activeTileId).toBeNull();
      expect(s.phase).toBe('AWAIT_END_TURN');
    }

    // Landing on level 5 hotel skips build prompt
    s = setPlayer({ ...s, phase: 'AWAIT_ROLL', activeTileId: null, canRollAgain: false }, 'p1', {
      position: 38,
    });
    s = gameReducer(s, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 1 (hotel level 5)
    expect(s.phase).toBe('AWAIT_END_TURN');
    expect(s.activeTileId).toBeNull();
  });

  it('skips build prompt on own station or utility', () => {
    let s = setProp(createTestState(), 5, { owner: 'p1' });
    s = setPlayer(s, 'p1', { position: 2 });
    s = gameReducer(s, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 5 (station)
    expect(s.phase).toBe('AWAIT_END_TURN');
    expect(s.activeTileId).toBeNull();

    let s2 = setProp(createTestState(), 12, { owner: 'p1' });
    s2 = setPlayer(s2, 'p1', { position: 9 });
    s2 = gameReducer(s2, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 12 (utility)
    expect(s2.phase).toBe('AWAIT_END_TURN');
    expect(s2.activeTileId).toBeNull();
  });

  it('SKIP_BUILD advances to AWAIT_ROLL on doubles and AWAIT_END_TURN on normal roll', () => {
    let sNormal = setProp(createTestState(), 3, { owner: 'p1', houses: 0 });
    sNormal = setPlayer(sNormal, 'p1', { position: 0, cash: 10 }); // cannot afford house ($50)
    sNormal = gameReducer(sNormal, { type: 'ROLL_DICE', dice: [1, 2] });
    expect(sNormal.phase).toBe('AWAIT_BUILD_DECISION');
    expect(canBuildOnCurrentTile(sNormal, 'p1', 3).allowed).toBe(false);
    expect(gameReducer(sNormal, { type: 'BUILD_CURRENT_TILE' })).toBe(sNormal);
    sNormal = gameReducer(sNormal, { type: 'SKIP_BUILD' });
    expect(sNormal.phase).toBe('AWAIT_END_TURN');
    expect(sNormal.activeTileId).toBeNull();

    let sDouble = setProp(createTestState(), 6, { owner: 'p1', houses: 1 });
    sDouble = setPlayer(sDouble, 'p1', { position: 0, cash: 500 });
    sDouble = gameReducer(sDouble, { type: 'ROLL_DICE', dice: [3, 3] }); // doubles -> 6
    expect(sDouble.phase).toBe('AWAIT_BUILD_DECISION');
    sDouble = gameReducer(sDouble, { type: 'SKIP_BUILD' });
    expect(sDouble.phase).toBe('AWAIT_ROLL');
    expect(sDouble.activeTileId).toBeNull();
    expect(sDouble.properties[6].houses).toBe(1);
  });

  it('opens AWAIT_BUILD_DECISION when landing on own property via Chance #2 (Hậu Giang)', () => {
    let s = setPlayer(createTestState(), 'p1', { position: 4, cash: 500 });
    s = setProp(s, 24, { owner: 'p1', houses: 2 });
    s = { ...s, chanceDeck: [2] }; // move_to 24

    s = gameReducer(s, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 7 (Chance)
    expect(s.phase).toBe('CARD_DISPLAY');
    s = gameReducer(s, { type: 'APPLY_ACTIVE_CARD' });
    expect(s.players.p1.position).toBe(24);
    expect(s.phase).toBe('AWAIT_BUILD_DECISION');
    expect(s.activeTileId).toBe(24);

    s = gameReducer(s, { type: 'BUILD_CURRENT_TILE' });
    expect(s.properties[24].houses).toBe(3);
    expect(s.players.p1.cash).toBe(350); // houseCost 150
    expect(s.phase).toBe('AWAIT_END_TURN');
  });

  it('allows unlimited houses and hotels across 15+ properties without any cap', () => {
    const propertyIds = PURCHASABLE_TILE_IDS.filter((id) => getTileById(id).type === 'property');
    expect(propertyIds.length).toBe(22);

    let s = setPlayer(createTestState(), 'p1', { cash: 50000 });
    for (const id of propertyIds) {
      s = setProp(s, id, { owner: 'p1', houses: 4 });
    }
    // Upgrade 15 different properties to hotels (5) — would exceed old 12-hotel cap!
    for (let i = 0; i < 15; i += 1) {
      const tileId = propertyIds[i];
      s = {
        ...s,
        phase: 'AWAIT_BUILD_DECISION',
        currentPlayerId: 'p1',
        activeTileId: tileId,
      };
      const check = canBuildOnCurrentTile(s, 'p1', tileId);
      expect(check.allowed).toBe(true);
      expect(check.nextHouses).toBe(5);
      s = gameReducer(s, { type: 'BUILD_CURRENT_TILE' });
      expect(s.properties[tileId].houses).toBe(5);
    }
    const hotelCount = propertyIds.filter((id) => s.properties[id].houses === 5).length;
    expect(hotelCount).toBe(15);
  });

  it('SELL_HOUSE downgrades 1 level (including hotel 5->4) for 50% refund without even-sell check', () => {
    let s = setProp(createTestState(), 1, { owner: 'p1', houses: 5 });
    s = setProp(s, 3, { owner: 'p1', houses: 0 }); // uneven group is allowed!
    s = setPlayer(s, 'p1', { cash: 500 });

    const check5 = canSellHouseOnTile(s, 'p1', 1);
    expect(check5).toEqual({ allowed: true, refund: 25, targetHouses: 4 });
    expect(canSellHouseOnTile(s, 'p1', 3).allowed).toBe(false);

    s = gameReducer(s, { type: 'SELL_HOUSE', playerId: 'p1', tileId: 1 });
    expect(s.properties[1]).toEqual({ owner: 'p1', houses: 4 });
    expect(s.players.p1.cash).toBe(525);

    s = gameReducer(s, { type: 'SELL_HOUSE', playerId: 'p1', tileId: 1 });
    expect(s.properties[1]).toEqual({ owner: 'p1', houses: 3 });
    expect(s.players.p1.cash).toBe(550);
  });

  it('SELL_PROPERTY sells empty land (50%) or built land (50% land + 50% buildings), resets ownership, and works in DEBT_RESOLUTION', () => {
    let s = setPlayer(createTestState(), 'p1', { cash: 100 });
    s = setProp(s, 12, { owner: 'p1', houses: 0 }); // Utility price 150 -> landValue 75
    s = setProp(s, 1, { owner: 'p1', houses: 3 }); // price 60 -> land 30, 3*50/2=75 -> total 105

    const emptyCheck = canSellProperty(s, 'p1', 12);
    expect(emptyCheck).toEqual({ allowed: true, landValue: 75, buildingsValue: 0, totalValue: 75 });
    s = gameReducer(s, { type: 'SELL_PROPERTY', playerId: 'p1', tileId: 12 });
    expect(s.properties[12]).toEqual({ owner: null, houses: 0 });
    expect(s.players.p1.cash).toBe(175);

    // Opponent can buy tile 12 again after it is sold
    let oppTurn = setPlayer({ ...s, currentPlayerId: 'p2', phase: 'AWAIT_ROLL' }, 'p2', {
      position: 9,
      cash: 500,
    });
    oppTurn = gameReducer(oppTurn, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 12
    expect(oppTurn.phase).toBe('AWAIT_BUY_DECISION');
    oppTurn = gameReducer(oppTurn, { type: 'BUY_PROPERTY' });
    expect(oppTurn.properties[12].owner).toBe('p2');

    // Selling built land during DEBT_RESOLUTION pays off debt
    let debtState: GameState = {
      ...s,
      phase: 'DEBT_RESOLUTION',
      pendingDebt: {
        debtorId: 'p1',
        creditorId: 'bank',
        amount: 250,
        reason: 'Thuế',
        returnPhase: 'AWAIT_END_TURN',
      },
    };
    const builtCheck = canSellProperty(debtState, 'p1', 1);
    expect(builtCheck).toEqual({ allowed: true, landValue: 30, buildingsValue: 75, totalValue: 105 });
    debtState = gameReducer(debtState, { type: 'SELL_PROPERTY', playerId: 'p1', tileId: 1 });
    expect(debtState.properties[1]).toEqual({ owner: null, houses: 0 });
    expect(debtState.players.p1.cash).toBe(280);
    debtState = gameReducer(debtState, { type: 'PAY_DEBT' });
    expect(debtState.phase).toBe('AWAIT_END_TURN');
    expect(debtState.pendingDebt).toBeNull();
    expect(debtState.players.p1.cash).toBe(30);
  });

  it('computes net worth and max liquidatable cash accurately', () => {
    let s = setPlayer(createTestState(), 'p1', { cash: 100 });
    s = setProp(s, 1, { owner: 'p1', houses: 2 }); // price 60, houses 2*50=100, liq 30+50=80
    s = setProp(s, 37, { owner: 'p1', houses: 0 }); // price 350, liq 175
    expect(computeNetWorth(s, 'p1')).toBe(100 + 60 + 100 + 350);
    expect(computeMaxLiquidatableCash(s, 'p1')).toBe(100 + 80 + 175);
  });
});

describe('trading', () => {
  it('allows trading unbuilt tile even when sibling in color group has houses, blocks tile with houses > 0, and resolves debt', () => {
    let s = setProp(createTestState(), 1, { owner: 'p1', houses: 1 });
    s = setProp(s, 3, { owner: 'p1', houses: 0 });
    expect(canTradeTile(s, 'p1', 1).allowed).toBe(false);
    expect(canTradeTile(s, 'p1', 3).allowed).toBe(true);

    // Valid trade opened from DEBT_RESOLUTION
    let debtState = createTestState({
      phase: 'DEBT_RESOLUTION',
      pendingDebt: {
        debtorId: 'p1',
        creditorId: 'bank',
        amount: 200,
        reason: 'Thuế',
        returnPhase: 'AWAIT_END_TURN',
      },
    });
    debtState = setPlayer(debtState, 'p1', { cash: 50, jailCards: ['chance'] });
    debtState = setPlayer(debtState, 'p2', { cash: 500, jailCards: [] });
    debtState = setProp(debtState, 37, { owner: 'p1', houses: 0 });

    let t = gameReducer(debtState, { type: 'OPEN_TRADE', fromId: 'p1' });
    expect(t.phase).toBe('TRADE_COMPOSE');
    t = gameReducer(t, {
      type: 'SUBMIT_TRADE',
      proposal: {
        fromId: 'p1',
        toId: 'p2',
        offerCash: 0,
        requestCash: 200,
        offerTileIds: [37],
        requestTileIds: [],
        offerJailCards: 1,
        requestJailCards: 0,
      },
    });
    expect(t.phase).toBe('TRADE_REVIEW');
    t = gameReducer(t, { type: 'RESPOND_TRADE', accept: true });
    expect(t.phase).toBe('DEBT_RESOLUTION');
    expect(t.players.p1.cash).toBe(250);
    expect(t.players.p2.cash).toBe(300);
    expect(t.properties[37].owner).toBe('p2');
    expect(t.players.p1.jailCards).toEqual([]);
    expect(t.players.p2.jailCards).toEqual(['chance']);

    t = gameReducer(t, { type: 'PAY_DEBT' });
    expect(t.phase).toBe('AWAIT_END_TURN');
    expect(t.pendingDebt).toBeNull();
    expect(t.players.p1.cash).toBe(50);
  });

  it('restores returnPhase when trade is rejected', () => {
    let s = gameReducer(createTestState(), { type: 'OPEN_TRADE', fromId: 'p1' });
    s = gameReducer(s, {
      type: 'SUBMIT_TRADE',
      proposal: {
        fromId: 'p1',
        toId: 'p2',
        offerCash: 100,
        requestCash: 0,
        offerTileIds: [],
        requestTileIds: [],
        offerJailCards: 0,
        requestJailCards: 0,
      },
    });
    s = gameReducer(s, { type: 'RESPOND_TRADE', accept: false });
    expect(s.phase).toBe('AWAIT_ROLL');
    expect(s.trade).toBeNull();
  });
});

describe('jail rules', () => {
  it('supports paying $50 fine and using jail card (returning card to deck bottom)', () => {
    let s = setPlayer(createTestState({ phase: 'JAIL_DECISION' }), 'p1', {
      position: 10,
      inJail: true,
      cash: 200,
      jailCards: ['chance'],
    });
    const paid = gameReducer(s, { type: 'JAIL_PAY_FINE' });
    expect(paid.players.p1.inJail).toBe(false);
    expect(paid.players.p1.cash).toBe(150);
    expect(paid.phase).toBe('AWAIT_ROLL');

    const withShortDeck = { ...s, chanceDeck: [1, 2, 3] };
    const usedCard = gameReducer(withShortDeck, { type: 'JAIL_USE_CARD' });
    expect(usedCard.players.p1.inJail).toBe(false);
    expect(usedCard.players.p1.jailCards).toEqual([]);
    expect(usedCard.chanceDeck).toEqual([1, 2, 3, 8]);
    expect(usedCard.phase).toBe('AWAIT_ROLL');
  });

  it('frees player on doubles WITHOUT granting an extra turn and still offers build on own tile', () => {
    let s = setPlayer(createTestState({ phase: 'JAIL_DECISION' }), 'p1', {
      position: 10,
      inJail: true,
    });
    s = setProp(s, 16, { owner: 'p1', houses: 0 });
    s = gameReducer(s, { type: 'JAIL_ROLL_DOUBLES', dice: [3, 3] });
    expect(s.players.p1.inJail).toBe(false);
    expect(s.players.p1.position).toBe(16);
    expect(s.canRollAgain).toBe(false);
    expect(s.phase).toBe('AWAIT_BUILD_DECISION');

    s = gameReducer(s, { type: 'SKIP_BUILD' });
    expect(s.phase).toBe('AWAIT_END_TURN');
  });

  it('forces $50 fine on 3rd failed doubles, and opens DEBT_RESOLUTION with pendingMoveSteps when < $50', () => {
    let s = setPlayer(createTestState({ phase: 'JAIL_DECISION' }), 'p1', {
      position: 10,
      inJail: true,
      jailTurns: 2,
      cash: 100,
    });
    s = setProp(s, 13, { owner: 'p1', houses: 5 }); // hotel -> skips build prompt
    const ok = gameReducer(s, { type: 'JAIL_ROLL_DOUBLES', dice: [1, 2] });
    expect(ok.players.p1.inJail).toBe(false);
    expect(ok.players.p1.cash).toBe(50);
    expect(ok.players.p1.position).toBe(13);
    expect(ok.phase).toBe('AWAIT_END_TURN');

    let broke = setPlayer(s, 'p1', { cash: 20 });
    broke = setProp(broke, 1, { owner: 'p1', houses: 0 }); // sell value 30
    broke = gameReducer(broke, { type: 'JAIL_ROLL_DOUBLES', dice: [1, 2] });
    expect(broke.phase).toBe('DEBT_RESOLUTION');
    expect(broke.pendingDebt?.pendingMoveSteps).toBe(3);

    broke = gameReducer(broke, { type: 'SELL_PROPERTY', playerId: 'p1', tileId: 1 });
    expect(broke.players.p1.cash).toBe(50);
    broke = gameReducer(broke, { type: 'PAY_DEBT' });
    expect(broke.pendingDebt).toBeNull();
    expect(broke.players.p1.cash).toBe(0);
    expect(broke.players.p1.position).toBe(13);
    expect(broke.phase).toBe('AWAIT_END_TURN');
  });
});

describe('Chance & Community Chest cards', () => {
  it('Chance #4 from tile 36 passes GO (+$200), lands on 12, triggers AWAIT_UTILITY_CARD_ROLL, pays 10× roll', () => {
    let s = setPlayer(createTestState(), 'p1', { position: 33, cash: 500 });
    s = setProp(s, 12, { owner: 'p2' });
    s = { ...s, chanceDeck: [4, 1, 2] };

    s = gameReducer(s, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 36 (Chance)
    expect(s.phase).toBe('CARD_DISPLAY');
    expect(s.activeCard).toEqual({ deck: 'chance', cardId: 4 });

    s = gameReducer(s, { type: 'APPLY_ACTIVE_CARD' });
    expect(s.players.p1.position).toBe(12);
    expect(s.players.p1.cash).toBe(700);
    expect(s.chanceDeck).toEqual([1, 2, 4]);
    expect(s.phase).toBe('AWAIT_UTILITY_CARD_ROLL');

    s = gameReducer(s, { type: 'ROLL_UTILITY_CARD_DICE', dice: [3, 4] }); // 7 * 10 = $70
    expect(s.players.p1.cash).toBe(630);
    expect(s.players.p2.cash).toBe(1570);
    expect(s.phase).toBe('AWAIT_END_TURN');
  });

  it('Chance #5/#6 moves to nearest station and charges 2× station rent', () => {
    let s = setPlayer(createTestState(), 'p1', { position: 4, cash: 500 });
    s = setProp(s, 15, { owner: 'p2' });
    s = setProp(s, 25, { owner: 'p2' }); // 2 stations -> normal $50, card 2× -> $100
    s = { ...s, chanceDeck: [5, 7] };

    s = gameReducer(s, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 7
    s = gameReducer(s, { type: 'APPLY_ACTIVE_CARD' });
    expect(s.players.p1.position).toBe(15);
    expect(s.players.p1.cash).toBe(400);
    expect(s.players.p2.cash).toBe(1600);
  });

  it('Chance #9 moves back 3 steps: 7->4 Income Tax, 36->33 Community Chest chain', () => {
    let s1 = setPlayer(createTestState(), 'p1', { position: 4, cash: 1500 });
    s1 = { ...s1, chanceDeck: [9] };
    s1 = gameReducer(s1, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 7
    s1 = gameReducer(s1, { type: 'APPLY_ACTIVE_CARD' });
    expect(s1.players.p1.position).toBe(4);
    expect(s1.players.p1.cash).toBe(1350); // auto-deducts min($200, 10% of $1500 = $150)
    expect(s1.phase).toBe('AWAIT_END_TURN');

    let s2 = setPlayer(createTestState(), 'p1', { position: 33 });
    s2 = { ...s2, chanceDeck: [9], communityDeck: [2] }; // CC #2 gain $200
    s2 = gameReducer(s2, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 36
    s2 = gameReducer(s2, { type: 'APPLY_ACTIVE_CARD' });
    expect(s2.players.p1.position).toBe(33);
    expect(s2.phase).toBe('CARD_DISPLAY');
    expect(s2.activeCard).toEqual({ deck: 'community', cardId: 2 });
    s2 = gameReducer(s2, { type: 'APPLY_ACTIVE_CARD' });
    expect(s2.players.p1.cash).toBe(1700);
  });

  it('keeps Get Out Of Jail Free card (Chance #8 / CC #5) out of deck until used', () => {
    let s = setPlayer(createTestState(), 'p1', { position: 4 });
    s = { ...s, chanceDeck: [8, 1] };
    s = gameReducer(s, { type: 'ROLL_DICE', dice: [1, 2] });
    s = gameReducer(s, { type: 'APPLY_ACTIVE_CARD' });
    expect(s.players.p1.jailCards).toEqual(['chance']);
    expect(s.chanceDeck).toEqual([1]);

    let s2 = setPlayer(createTestState(), 'p1', { position: 0 });
    s2 = { ...s2, communityDeck: [5, 2] };
    s2 = gameReducer(s2, { type: 'ROLL_DICE', dice: [1, 1] }); // lands on 2 (CC)
    s2 = gameReducer(s2, { type: 'APPLY_ACTIVE_CARD' });
    expect(s2.players.p1.jailCards).toEqual(['community']);
    expect(s2.communityDeck).toEqual([2]);
  });

  it('applies repairs (Chance #11 / CC #14) and pay_opponent (Chance #15)', () => {
    let s = setPlayer(createTestState(), 'p1', { position: 4, cash: 1000 });
    s = setProp(s, 1, { owner: 'p1', houses: 2 });
    s = setProp(s, 3, { owner: 'p1', houses: 5 }); // 1 hotel
    s = { ...s, chanceDeck: [11] }; // $25*2 + $100*1 = $150
    s = gameReducer(s, { type: 'ROLL_DICE', dice: [1, 2] });
    s = gameReducer(s, { type: 'APPLY_ACTIVE_CARD' });
    expect(s.players.p1.cash).toBe(850);

    let s2 = setPlayer(createTestState(), 'p1', { position: 0, cash: 1000 });
    s2 = setProp(s2, 1, { owner: 'p1', houses: 2 });
    s2 = setProp(s2, 3, { owner: 'p1', houses: 5 }); // $40*2 + $115*1 = $195
    s2 = { ...s2, communityDeck: [14] };
    s2 = gameReducer(s2, { type: 'ROLL_DICE', dice: [1, 1] });
    s2 = gameReducer(s2, { type: 'APPLY_ACTIVE_CARD' });
    expect(s2.players.p1.cash).toBe(805);

    let s3 = setPlayer(createTestState(), 'p1', { position: 4, cash: 1000 });
    s3 = { ...s3, chanceDeck: [15] };
    s3 = gameReducer(s3, { type: 'ROLL_DICE', dice: [1, 2] });
    s3 = gameReducer(s3, { type: 'APPLY_ACTIVE_CARD' });
    expect(s3.players.p1.cash).toBe(950);
    expect(s3.players.p2.cash).toBe(1550);
  });

  it('CC #9 opens DEBT_RESOLUTION with debtorId === opponent when opponent lacks $10', () => {
    let s = setPlayer(createTestState(), 'p1', { position: 0, cash: 500 });
    s = setPlayer(s, 'p2', { cash: 5 });
    s = setProp(s, 1, { owner: 'p2', houses: 0 }); // sell value 30
    s = { ...s, communityDeck: [9] };

    s = gameReducer(s, { type: 'ROLL_DICE', dice: [1, 1] }); // lands on 2 (CC), doubles!
    s = gameReducer(s, { type: 'APPLY_ACTIVE_CARD' });
    expect(s.phase).toBe('DEBT_RESOLUTION');
    expect(s.pendingDebt?.debtorId).toBe('p2');
    expect(s.pendingDebt?.creditorId).toBe('p1');
    expect(s.pendingDebt?.amount).toBe(10);

    // P2 sells tile 1 to pay $10, then P1 resumes AWAIT_ROLL (doubles)
    s = gameReducer(s, { type: 'SELL_PROPERTY', playerId: 'p2', tileId: 1 });
    expect(s.players.p2.cash).toBe(35);
    s = gameReducer(s, { type: 'PAY_DEBT' });
    expect(s.players.p2.cash).toBe(25);
    expect(s.players.p1.cash).toBe(510);
    expect(s.pendingDebt).toBeNull();
    expect(s.phase).toBe('AWAIT_ROLL');
  });
});

describe('debt liquidation and bankruptcy', () => {
  it('bankruptcy to opponent liquidates buildings at 50% and transfers cash, properties, and jail cards', () => {
    let s = createTestState({
      phase: 'DEBT_RESOLUTION',
      pendingDebt: {
        debtorId: 'p1',
        creditorId: 'p2',
        amount: 2000,
        reason: 'Tiền thuê',
        returnPhase: 'AWAIT_END_TURN',
      },
    });
    s = setPlayer(s, 'p1', { cash: 100, jailCards: ['chance'] });
    s = setPlayer(s, 'p2', { cash: 500, jailCards: ['community'] });
    s = setProp(s, 1, { owner: 'p1', houses: 2 }); // refund 50
    s = setProp(s, 3, { owner: 'p1', houses: 5 }); // refund 125
    s = setProp(s, 37, { owner: 'p1', houses: 0 });

    s = gameReducer(s, { type: 'DECLARE_BANKRUPTCY', playerId: 'p1' });
    expect(s.phase).toBe('GAME_OVER');
    expect(s.winnerId).toBe('p2');
    expect(s.players.p1.bankrupt).toBe(true);
    expect(s.players.p1.cash).toBe(0);
    expect(s.players.p1.jailCards).toEqual([]);
    expect(s.players.p2.cash).toBe(500 + 100 + 50 + 125);
    expect(s.players.p2.jailCards).toEqual(['community', 'chance']);
    expect(s.properties[1]).toEqual({ owner: 'p2', houses: 0 });
    expect(s.properties[3]).toEqual({ owner: 'p2', houses: 0 });
    expect(s.properties[37]).toEqual({ owner: 'p2', houses: 0 });
  });

  it('bankruptcy to bank resets properties to unowned and returns jail cards to decks', () => {
    let s = createTestState({
      phase: 'DEBT_RESOLUTION',
      pendingDebt: {
        debtorId: 'p1',
        creditorId: 'bank',
        amount: 2000,
        reason: 'Thuế',
        returnPhase: 'AWAIT_END_TURN',
      },
      chanceDeck: [1, 2],
    });
    s = setPlayer(s, 'p1', { cash: 50, jailCards: ['chance'] });
    s = setProp(s, 1, { owner: 'p1', houses: 2 });
    s = setProp(s, 3, { owner: 'p1', houses: 5 });
    s = setProp(s, 37, { owner: 'p1', houses: 0 });

    s = gameReducer(s, { type: 'DECLARE_BANKRUPTCY', playerId: 'p1' });
    expect(s.phase).toBe('GAME_OVER');
    expect(s.winnerId).toBe('p2');
    expect(s.properties[1]).toEqual({ owner: null, houses: 0 });
    expect(s.properties[3]).toEqual({ owner: null, houses: 0 });
    expect(s.properties[37]).toEqual({ owner: null, houses: 0 });
    expect(s.chanceDeck).toEqual([1, 2, 8]);
  });
});

describe('cash event timing metadata & walk-to-jail trace', () => {
  it('tags pass-GO and landing rent/tax CashEvents with tileId and trigger', () => {
    // Passing GO (+$200) + landing on opponent property (tile 3, rent $4)
    let s = setPlayer(createTestState(), 'p1', { position: 38, cash: 500 });
    s = setProp(s, 3, { owner: 'p2', houses: 0 });
    s = gameReducer(s, { type: 'ROLL_DICE', dice: [2, 3] }); // 38 -> 39,0,1,2,3

    const goEvent = s.cashEvents.find((e) => e.playerId === 'p1' && e.delta === 200);
    expect(goEvent).toMatchObject({ tileId: 0, trigger: 'pass_go' });

    const rentLoss = s.cashEvents.find((e) => e.playerId === 'p1' && e.delta === -4);
    const rentGain = s.cashEvents.find((e) => e.playerId === 'p2' && e.delta === 4);
    expect(rentLoss).toMatchObject({ tileId: 3, trigger: 'landing' });
    expect(rentGain).toMatchObject({ tileId: 3, trigger: 'landing' });

    // Luxury tax on tile 38
    let st = setPlayer(createTestState(), 'p1', { position: 35, cash: 500 });
    st = gameReducer(st, { type: 'ROLL_DICE', dice: [1, 2] });
    const taxEvent = st.cashEvents.find((e) => e.playerId === 'p1' && e.delta === -100);
    expect(taxEvent).toMatchObject({ tileId: 38, trigger: 'landing' });
  });

  it('preserves walk path to Tile 30 with thenJail:true, while 3x doubles and jail card stay instant', () => {
    // Walking onto Tile 30 ("VÀO TÙ")
    let s = setPlayer(createTestState(), 'p1', { position: 27 });
    s = gameReducer(s, { type: 'ROLL_DICE', dice: [1, 2] });
    expect(s.players.p1.position).toBe(10);
    expect(s.players.p1.inJail).toBe(true);
    expect(s.lastMovement?.thenJail).toBe(true);
    expect(s.lastMovement?.instant).toBeUndefined();
    expect(s.lastMovement?.path).toEqual([28, 29, 30]);

    // 3rd consecutive doubles -> instant jump
    let s3 = setPlayer(createTestState({ consecutiveDoubles: 2 }), 'p1', { position: 5 });
    s3 = gameReducer(s3, { type: 'ROLL_DICE', dice: [2, 2] });
    expect(s3.players.p1.inJail).toBe(true);
    expect(s3.lastMovement?.instant).toBe(true);
    expect(s3.lastMovement?.thenJail).toBeUndefined();
    expect(s3.lastMovement?.path).toEqual([10]);
  });
});
