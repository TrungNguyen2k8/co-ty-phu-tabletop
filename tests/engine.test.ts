import { describe, expect, it } from 'vitest';
import { createInitialSetupState, createNewGameState, gameReducer } from '../src/engine/gameEngine';
import {
  canBuildOnTile,
  canMortgageTile,
  canSellOnTile,
  canTradeTile,
  canUnmortgageTile,
  computeIncomeTax10Percent,
  computeMaxLiquidatableCash,
  computeNetWorth,
  computeRent,
  getSellHotelTargetLevel,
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
  it('initializes setup state and starts a new game with 32 houses, 12 hotels, 16-card decks', () => {
    const setup = createInitialSetupState();
    expect(setup.phase).toBe('SETUP');
    expect(setup.bankHouses).toBe(32);
    expect(setup.bankHotels).toBe(12);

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

  it('allows extra roll on doubles and sends player to Jail on 3rd consecutive double without +$200', () => {
    let s = setPlayer(createTestState(), 'p1', { position: 0, cash: 1000 });
    s = gameReducer(s, { type: 'ROLL_DICE', dice: [3, 3] }); // lands on 6 (light_blue unowned)
    expect(s.consecutiveDoubles).toBe(1);
    expect(s.canRollAgain).toBe(true);
    s = gameReducer(s, { type: 'BUY_PROPERTY' });
    expect(s.phase).toBe('AWAIT_ROLL'); // rolls again automatically!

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
    sTax = gameReducer(sTax, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 4
    expect(sTax.phase).toBe('TAX_CHOICE');
    expect(computeIncomeTax10Percent(sTax, 'p1')).toBe(106); // floor((1000 + 60) / 10)
    sTax = gameReducer(sTax, { type: 'CHOOSE_INCOME_TAX', mode: 'percent10' });
    expect(sTax.players.p1.cash).toBe(894);
    expect(sTax.phase).toBe('AWAIT_END_TURN');

    let sLux = setPlayer(createTestState(), 'p1', { position: 35, cash: 500 });
    sLux = gameReducer(sLux, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 38
    expect(sLux.players.p1.cash).toBe(400);
    expect(sLux.phase).toBe('AWAIT_END_TURN');
  });
});

describe('rent calculations', () => {
  it('computes base, monopoly ×2, houses 1..4, hotel, and mortgaged ($0) rents', () => {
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

    // Mortgaged -> $0
    expect(computeRent(setProp(s, 1, { owner: 'p1', mortgaged: true }), 1, 7)).toBe(0);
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
    // Non-doubles roll: lands on tile 3 (price 60) -> AWAIT_END_TURN after skip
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

    // Doubles roll: lands on tile 6 (price 100) -> AWAIT_ROLL after skip
    let sDouble = setPlayer(createTestState(), 'p1', { position: 0, cash: 500 });
    sDouble = gameReducer(sDouble, { type: 'ROLL_DICE', dice: [3, 3] });
    expect(sDouble.phase).toBe('AWAIT_BUY_DECISION');
    sDouble = gameReducer(sDouble, { type: 'SKIP_BUY' });
    expect(sDouble.phase).toBe('AWAIT_ROLL');
    expect(sDouble.properties[6].owner).toBeNull();

    // Works cleanly when player cannot afford the property
    let sBroke = setPlayer(createTestState(), 'p1', { position: 0, cash: 20 });
    sBroke = gameReducer(sBroke, { type: 'ROLL_DICE', dice: [1, 2] });
    expect(sBroke.phase).toBe('AWAIT_BUY_DECISION');
    sBroke = gameReducer(sBroke, { type: 'SKIP_BUY' });
    expect(sBroke.phase).toBe('AWAIT_END_TURN');
    expect(sBroke.properties[3].owner).toBeNull();
    expect(sBroke.players.p1.cash).toBe(20);
  });
});

describe('building, hotel shortage fallback, mortgage & unmortgage', () => {
  it('enforces monopoly, mortgaged-group block, even build/sell, and bank 32-house / 12-hotel limits', () => {
    let s = setProp(createTestState(), 1, { owner: 'p1', houses: 0 });
    expect(canBuildOnTile(s, 'p1', 1).allowed).toBe(false); // incomplete group

    s = setProp(s, 3, { owner: 'p1', houses: 0, mortgaged: true });
    expect(canBuildOnTile(s, 'p1', 1).allowed).toBe(false); // mortgaged group

    s = setProp(s, 3, { owner: 'p1', houses: 0, mortgaged: false });
    s = gameReducer(s, { type: 'BUILD_HOUSE', playerId: 'p1', tileId: 1 });
    expect(s.properties[1].houses).toBe(1);
    expect(s.bankHouses).toBe(31);
    expect(s.players.p1.cash).toBe(1450);

    // Even build: cannot build 2nd house on tile 1 while tile 3 has 0
    expect(canBuildOnTile(s, 'p1', 1).allowed).toBe(false);
    // Even sell: cannot sell tile 3 (0 houses)
    expect(canSellOnTile(s, 'p1', 3).allowed).toBe(false);

    // Build tile 3 to 1, then both to 4, then upgrade tile 1 to hotel (returns 4 houses!)
    s = gameReducer(s, { type: 'BUILD_HOUSE', playerId: 'p1', tileId: 3 });
    for (let i = 0; i < 3; i += 1) {
      s = gameReducer(s, { type: 'BUILD_HOUSE', playerId: 'p1', tileId: 1 });
      s = gameReducer(s, { type: 'BUILD_HOUSE', playerId: 'p1', tileId: 3 });
    }
    expect(s.properties[1].houses).toBe(4);
    expect(s.properties[3].houses).toBe(4);
    expect(s.bankHouses).toBe(24);

    // Respect bankHotels === 0
    expect(canBuildOnTile({ ...s, bankHotels: 0 }, 'p1', 1).allowed).toBe(false);

    s = gameReducer(s, { type: 'BUILD_HOUSE', playerId: 'p1', tileId: 1 });
    expect(s.properties[1].houses).toBe(5);
    expect(s.bankHotels).toBe(11);
    expect(s.bankHouses).toBe(28); // 4 houses returned!

    // Even sell: cannot sell tile 3 (4 houses) while tile 1 has hotel (5)
    expect(canSellOnTile(s, 'p1', 3).allowed).toBe(false);

    // Normal hotel downgrade when bankHouses >= 4
    expect(getSellHotelTargetLevel(s)).toBe(4);
    const cashBeforeSell = s.players.p1.cash;
    s = gameReducer(s, { type: 'SELL_HOUSE', playerId: 'p1', tileId: 1 });
    expect(s.properties[1].houses).toBe(4);
    expect(s.bankHotels).toBe(12);
    expect(s.bankHouses).toBe(24);
    expect(s.players.p1.cash).toBe(cashBeforeSell + 25);

    // Hotel downgrade fallback during bank house shortage (bankHouses = 2 < 4)
    let shortage = setProp(s, 1, { owner: 'p1', houses: 5 });
    shortage = { ...shortage, bankHouses: 2, bankHotels: 11 };
    expect(getSellHotelTargetLevel(shortage)).toBe(2);
    const sellCheck = canSellOnTile(shortage, 'p1', 1);
    expect(sellCheck.allowed).toBe(true);
    expect(sellCheck.targetHouses).toBe(2);
    expect(sellCheck.refund).toBe(Math.floor((3 * 50) / 2)); // 75

    const afterShortageSell = gameReducer(shortage, { type: 'SELL_HOUSE', playerId: 'p1', tileId: 1 });
    expect(afterShortageSell.properties[1].houses).toBe(2);
    expect(afterShortageSell.bankHouses).toBe(0);
    expect(afterShortageSell.bankHotels).toBe(12);
    expect(afterShortageSell.players.p1.cash).toBe(shortage.players.p1.cash + 75);
  });

  it('mortgages at 50% (blocked if buildings exist) and unmortgages with exact Math.ceil(mv * 11 / 10)', () => {
    let s = setProp(createTestState(), 12, { owner: 'p1' }); // Utility price 150 -> mv 75 -> unmortgage 83
    s = setProp(s, 37, { owner: 'p1' }); // Le Loi price 350 -> mv 175 -> unmortgage 193
    s = setProp(s, 1, { owner: 'p1', houses: 1 });
    s = setProp(s, 3, { owner: 'p1', houses: 0 });

    expect(canMortgageTile(s, 'p1', 3).allowed).toBe(false); // group has building on tile 1

    const cash0 = s.players.p1.cash;
    s = gameReducer(s, { type: 'MORTGAGE_PROPERTY', playerId: 'p1', tileId: 12 });
    expect(s.properties[12].mortgaged).toBe(true);
    expect(s.players.p1.cash).toBe(cash0 + 75);
    expect(canUnmortgageTile(s, 'p1', 12).cost).toBe(83);

    s = gameReducer(s, { type: 'UNMORTGAGE_PROPERTY', playerId: 'p1', tileId: 12 });
    expect(s.properties[12].mortgaged).toBe(false);
    expect(s.players.p1.cash).toBe(cash0 + 75 - 83);

    const cash1 = s.players.p1.cash;
    s = gameReducer(s, { type: 'MORTGAGE_PROPERTY', playerId: 'p1', tileId: 37 });
    expect(s.players.p1.cash).toBe(cash1 + 175);
    expect(canUnmortgageTile(s, 'p1', 37).cost).toBe(193);
    s = gameReducer(s, { type: 'UNMORTGAGE_PROPERTY', playerId: 'p1', tileId: 37 });
    expect(s.players.p1.cash).toBe(cash1 + 175 - 193);
  });

  it('computes net worth and max liquidatable cash accurately', () => {
    let s = setPlayer(createTestState(), 'p1', { cash: 100 });
    s = setProp(s, 1, { owner: 'p1', houses: 2, mortgaged: false }); // price 60, houses 2*50=100, liq 50+30=80
    s = setProp(s, 37, { owner: 'p1', houses: 0, mortgaged: true }); // mv 175, liq 0
    expect(computeNetWorth(s, 'p1')).toBe(100 + 60 + 100 + 175);
    expect(computeMaxLiquidatableCash(s, 'p1')).toBe(100 + 80);
  });
});

describe('trading', () => {
  it('blocks built color group trades, preserves mortgage status, transfers jail cards, and resolves from debt', () => {
    let s = setProp(createTestState(), 1, { owner: 'p1', houses: 1 });
    s = setProp(s, 3, { owner: 'p1', houses: 0 });
    expect(canTradeTile(s, 'p1', 3).allowed).toBe(false);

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
    debtState = setProp(debtState, 37, { owner: 'p1', mortgaged: true });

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
    expect(t.properties[37].mortgaged).toBe(true);
    expect(t.players.p1.jailCards).toEqual([]);
    expect(t.players.p2.jailCards).toEqual(['chance']);

    // Now P1 can pay debt!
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

  it('frees player on doubles WITHOUT granting an extra turn', () => {
    let s = setPlayer(createTestState({ phase: 'JAIL_DECISION' }), 'p1', {
      position: 10,
      inJail: true,
    });
    s = setProp(s, 16, { owner: 'p1' }); // land on own prop
    s = gameReducer(s, { type: 'JAIL_ROLL_DOUBLES', dice: [3, 3] });
    expect(s.players.p1.inJail).toBe(false);
    expect(s.players.p1.position).toBe(16);
    expect(s.canRollAgain).toBe(false);
    expect(s.phase).toBe('AWAIT_END_TURN');
  });

  it('forces $50 fine on 3rd failed doubles, and opens DEBT_RESOLUTION with pendingMoveSteps when < $50', () => {
    let s = setPlayer(createTestState({ phase: 'JAIL_DECISION' }), 'p1', {
      position: 10,
      inJail: true,
      jailTurns: 2,
      cash: 100,
    });
    s = setProp(s, 13, { owner: 'p1' }); // own tile
    const ok = gameReducer(s, { type: 'JAIL_ROLL_DOUBLES', dice: [1, 2] });
    expect(ok.players.p1.inJail).toBe(false);
    expect(ok.players.p1.cash).toBe(50);
    expect(ok.players.p1.position).toBe(13);
    expect(ok.phase).toBe('AWAIT_END_TURN');

    let broke = setPlayer(s, 'p1', { cash: 20 });
    broke = setProp(broke, 1, { owner: 'p1' }); // mortgage value 30
    broke = gameReducer(broke, { type: 'JAIL_ROLL_DOUBLES', dice: [1, 2] });
    expect(broke.phase).toBe('DEBT_RESOLUTION');
    expect(broke.pendingDebt?.pendingMoveSteps).toBe(3);

    broke = gameReducer(broke, { type: 'MORTGAGE_PROPERTY', playerId: 'p1', tileId: 1 });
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
    expect(s.players.p1.cash).toBe(700); // +$200 passing GO!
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
    let s1 = setPlayer(createTestState(), 'p1', { position: 4 });
    s1 = { ...s1, chanceDeck: [9] };
    s1 = gameReducer(s1, { type: 'ROLL_DICE', dice: [1, 2] }); // lands on 7
    s1 = gameReducer(s1, { type: 'APPLY_ACTIVE_CARD' });
    expect(s1.players.p1.position).toBe(4);
    expect(s1.phase).toBe('TAX_CHOICE');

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
    s = setProp(s, 1, { owner: 'p2' }); // mv 30
    s = { ...s, communityDeck: [9] };

    s = gameReducer(s, { type: 'ROLL_DICE', dice: [1, 1] }); // lands on 2 (CC), doubles!
    s = gameReducer(s, { type: 'APPLY_ACTIVE_CARD' });
    expect(s.phase).toBe('DEBT_RESOLUTION');
    expect(s.pendingDebt?.debtorId).toBe('p2');
    expect(s.pendingDebt?.creditorId).toBe('p1');
    expect(s.pendingDebt?.amount).toBe(10);

    // P2 mortgages tile 1 to pay $10, then P1 resumes AWAIT_ROLL (doubles)
    s = gameReducer(s, { type: 'MORTGAGE_PROPERTY', playerId: 'p2', tileId: 1 });
    expect(s.players.p2.cash).toBe(35);
    s = gameReducer(s, { type: 'PAY_DEBT' });
    expect(s.players.p2.cash).toBe(25);
    expect(s.players.p1.cash).toBe(510);
    expect(s.pendingDebt).toBeNull();
    expect(s.phase).toBe('AWAIT_ROLL');
  });
});

describe('debt liquidation and bankruptcy', () => {
  it('bankruptcy to opponent liquidates buildings at 50% and transfers cash, mortgaged props, and jail cards', () => {
    let s = createTestState({
      phase: 'DEBT_RESOLUTION',
      pendingDebt: {
        debtorId: 'p1',
        creditorId: 'p2',
        amount: 2000,
        reason: 'Tiền thuê',
        returnPhase: 'AWAIT_END_TURN',
      },
      bankHouses: 30,
      bankHotels: 11,
    });
    s = setPlayer(s, 'p1', { cash: 100, jailCards: ['chance'] });
    s = setPlayer(s, 'p2', { cash: 500, jailCards: ['community'] });
    s = setProp(s, 1, { owner: 'p1', houses: 2 }); // refund 50, +2 bankHouses
    s = setProp(s, 3, { owner: 'p1', houses: 5 }); // refund 125, +1 bankHotels
    s = setProp(s, 37, { owner: 'p1', mortgaged: true });

    s = gameReducer(s, { type: 'DECLARE_BANKRUPTCY', playerId: 'p1' });
    expect(s.phase).toBe('GAME_OVER');
    expect(s.winnerId).toBe('p2');
    expect(s.players.p1.bankrupt).toBe(true);
    expect(s.players.p1.cash).toBe(0);
    expect(s.players.p1.jailCards).toEqual([]);
    expect(s.players.p2.cash).toBe(500 + 100 + 50 + 125);
    expect(s.players.p2.jailCards).toEqual(['community', 'chance']);
    expect(s.properties[1]).toEqual({ owner: 'p2', houses: 0, mortgaged: false });
    expect(s.properties[3]).toEqual({ owner: 'p2', houses: 0, mortgaged: false });
    expect(s.properties[37]).toEqual({ owner: 'p2', houses: 0, mortgaged: true });
    expect(s.bankHouses).toBe(32);
    expect(s.bankHotels).toBe(12);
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
      bankHouses: 30,
      bankHotels: 11,
      chanceDeck: [1, 2],
    });
    s = setPlayer(s, 'p1', { cash: 50, jailCards: ['chance'] });
    s = setProp(s, 1, { owner: 'p1', houses: 2 });
    s = setProp(s, 3, { owner: 'p1', houses: 5 });
    s = setProp(s, 37, { owner: 'p1', mortgaged: true });

    s = gameReducer(s, { type: 'DECLARE_BANKRUPTCY', playerId: 'p1' });
    expect(s.phase).toBe('GAME_OVER');
    expect(s.winnerId).toBe('p2');
    expect(s.properties[1]).toEqual({ owner: null, houses: 0, mortgaged: false });
    expect(s.properties[3]).toEqual({ owner: null, houses: 0, mortgaged: false });
    expect(s.properties[37]).toEqual({ owner: null, houses: 0, mortgaged: false });
    expect(s.chanceDeck).toEqual([1, 2, 8]);
    expect(s.bankHouses).toBe(32);
    expect(s.bankHotels).toBe(12);
  });
});
