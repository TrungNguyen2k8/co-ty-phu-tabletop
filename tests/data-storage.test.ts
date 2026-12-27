import { beforeEach, describe, expect, it } from 'vitest';
import { soundEngine } from '../src/audio/soundEngine';
import {
  BOARD_TILES,
  COLOR_GROUP_LABELS,
  COLOR_GROUP_TILES,
  PURCHASABLE_TILE_IDS,
  STATION_IDS,
  UTILITY_IDS,
  getTileById,
} from '../src/data/boardData';
import {
  CHANCE_CARDS,
  COMMUNITY_CARDS,
  createShuffledDeck,
  getCardById,
} from '../src/data/cardsData';
import { PLAYER_COLORS, TOKENS, getTokenName } from '../src/data/tokensData';
import {
  PREFS_KEY,
  STORAGE_KEY,
  clearGameState,
  loadGameState,
  loadSoundPref,
  saveGameState,
  saveSoundPref,
} from '../src/storage/gameStorage';
import type { GameState, PropertyOwnership } from '../src/types/game';

function makeValidGameState(): GameState {
  const properties: Record<number, PropertyOwnership> = {};
  for (const id of PURCHASABLE_TILE_IDS) {
    properties[id] = { owner: null, houses: 0 };
  }
  return {
    version: 1,
    turn: 1,
    phase: 'AWAIT_ROLL',
    currentPlayerId: 'p1',
    players: {
      p1: {
        id: 'p1',
        name: 'An',
        tokenId: 'car',
        color: '#D32F2F',
        cash: 1500,
        position: 0,
        inJail: false,
        jailTurns: 0,
        jailCards: [],
        bankrupt: false,
      },
      p2: {
        id: 'p2',
        name: 'Bình',
        tokenId: 'hat',
        color: '#1976D2',
        cash: 1500,
        position: 0,
        inJail: false,
        jailTurns: 0,
        jailCards: [],
        bankrupt: false,
      },
    },
    properties,
    chanceDeck: Array.from({ length: 16 }, (_, i) => i + 1),
    communityDeck: Array.from({ length: 16 }, (_, i) => i + 1),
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

describe('boardData', () => {
  it('defines exactly 40 tiles with ids 0..39 and exact Vietnamese names', () => {
    expect(BOARD_TILES).toHaveLength(40);
    const expectedNames = [
      'BẮT ĐẦU',
      'TÂN KỲ TÂN QUÝ',
      'KHÍ VẬN',
      'LŨY BÁN BÍCH',
      'THUẾ THU NHẬP',
      'BẾN XE CẦN GIUỘC',
      'QUANG TRUNG',
      'CƠ HỘI',
      'NGUYỄN KIỆM',
      'CỘNG HÒA',
      'Ở TÙ / THĂM TÙ',
      'HOÀNG VĂN THỤ',
      'CÔNG TY ĐIỆN LỰC',
      'TRƯỜNG CHINH',
      'LÊ ĐẠI HÀNH',
      'BẾN XE MIỀN ĐÔNG',
      'NGUYỄN TRI PHƯƠNG',
      'KHÍ VẬN',
      'KHA VẠN CÂN',
      'PHẠM THẾ HIỂN',
      'BÃI ĐẬU XE MIỄN PHÍ',
      'HUỲNH TẤN PHÁT',
      'CƠ HỘI',
      'HÙNG VƯƠNG',
      'HẬU GIANG',
      'BẾN XE CHỢ LỚN',
      'AN DƯƠNG VƯƠNG',
      'NGUYỄN TRÃI',
      'CÔNG TY CẤP NƯỚC',
      'NGUYỄN TẤT THÀNH',
      'VÀO TÙ',
      'HAI BÀ TRƯNG',
      'VÕ THỊ SÁU',
      'KHÍ VẬN',
      'LƯƠNG ĐỊNH CỦA',
      'BẾN XE MIỀN TÂY',
      'CƠ HỘI',
      'LÊ LỢI',
      'THUẾ ĐẶC BIỆT',
      'NGUYỄN HUỆ',
    ];
    BOARD_TILES.forEach((tile, index) => {
      expect(tile.id).toBe(index);
      expect(tile.name).toBe(expectedNames[index]);
      expect(getTileById(index)).toBe(tile);
    });
    expect(() => getTileById(40)).toThrow(RangeError);
  });

  it('matches exact color groups, hexes, prices, rents, and houseCosts for all properties', () => {
    const expectedProps: Array<{
      id: number;
      group: string;
      hex: string;
      price: number;
      rents: readonly [number, number, number, number, number, number];
      houseCost: number;
    }> = [
      { id: 1, group: 'brown', hex: '#8B4513', price: 60, rents: [2, 10, 30, 90, 160, 250], houseCost: 50 },
      { id: 3, group: 'brown', hex: '#8B4513', price: 60, rents: [4, 20, 60, 180, 320, 450], houseCost: 50 },
      { id: 6, group: 'light_blue', hex: '#87CEEB', price: 100, rents: [6, 30, 90, 270, 400, 550], houseCost: 50 },
      { id: 8, group: 'light_blue', hex: '#87CEEB', price: 100, rents: [6, 30, 90, 270, 400, 550], houseCost: 50 },
      { id: 9, group: 'light_blue', hex: '#87CEEB', price: 120, rents: [8, 40, 100, 300, 450, 600], houseCost: 50 },
      { id: 11, group: 'teal', hex: '#008B8B', price: 140, rents: [10, 50, 150, 450, 625, 750], houseCost: 100 },
      { id: 13, group: 'teal', hex: '#008B8B', price: 140, rents: [10, 50, 150, 450, 625, 750], houseCost: 100 },
      { id: 14, group: 'teal', hex: '#008B8B', price: 160, rents: [12, 60, 180, 500, 700, 900], houseCost: 100 },
      { id: 16, group: 'magenta', hex: '#D81B60', price: 180, rents: [14, 70, 200, 550, 750, 950], houseCost: 100 },
      { id: 18, group: 'magenta', hex: '#D81B60', price: 180, rents: [14, 70, 200, 550, 750, 950], houseCost: 100 },
      { id: 19, group: 'magenta', hex: '#D81B60', price: 200, rents: [16, 80, 220, 600, 800, 1000], houseCost: 100 },
      { id: 21, group: 'orange_red', hex: '#F4511E', price: 220, rents: [18, 90, 250, 700, 875, 1050], houseCost: 150 },
      { id: 23, group: 'orange_red', hex: '#F4511E', price: 220, rents: [18, 90, 250, 700, 875, 1050], houseCost: 150 },
      { id: 24, group: 'orange_red', hex: '#F4511E', price: 240, rents: [20, 100, 300, 750, 925, 1100], houseCost: 150 },
      { id: 26, group: 'yellow', hex: '#FDD835', price: 260, rents: [22, 110, 330, 800, 975, 1150], houseCost: 150 },
      { id: 27, group: 'yellow', hex: '#FDD835', price: 260, rents: [22, 110, 330, 800, 975, 1150], houseCost: 150 },
      { id: 29, group: 'yellow', hex: '#FDD835', price: 280, rents: [24, 120, 360, 850, 1025, 1200], houseCost: 150 },
      { id: 31, group: 'sky_blue', hex: '#29B6F6', price: 300, rents: [26, 130, 390, 900, 1100, 1275], houseCost: 200 },
      { id: 32, group: 'sky_blue', hex: '#29B6F6', price: 300, rents: [26, 130, 390, 900, 1100, 1275], houseCost: 200 },
      { id: 34, group: 'sky_blue', hex: '#29B6F6', price: 320, rents: [28, 150, 450, 1000, 1200, 1400], houseCost: 200 },
      { id: 37, group: 'dark_blue', hex: '#1565C0', price: 350, rents: [35, 175, 500, 1100, 1300, 1500], houseCost: 200 },
      { id: 39, group: 'dark_blue', hex: '#1565C0', price: 400, rents: [50, 200, 600, 1400, 1700, 2000], houseCost: 200 },
    ];

    for (const expected of expectedProps) {
      const tile = getTileById(expected.id);
      expect(tile.type).toBe('property');
      expect(tile.colorGroup).toBe(expected.group);
      expect(tile.colorHex).toBe(expected.hex);
      expect(tile.price).toBe(expected.price);
      expect(tile.rents).toEqual(expected.rents);
      expect(tile.houseCost).toBe(expected.houseCost);
      expect(tile.sellValue).toBe(Math.floor(expected.price / 2));
      expect('mortgageValue' in tile).toBe(false);
      expect('unmortgageCost' in tile).toBe(false);
    }
  });

  it('computes exact sellValue (floor(price / 2)) across properties, stations, and utilities', () => {
    expect(getTileById(1).sellValue).toBe(30);
    expect(getTileById(5).sellValue).toBe(100);
    expect(getTileById(12).sellValue).toBe(75);
    expect(getTileById(28).sellValue).toBe(75);
    expect(getTileById(37).sellValue).toBe(175);
    expect(getTileById(39).sellValue).toBe(200);
  });

  it('exposes exact stations, utilities, purchasables, tax types, and color group mappings', () => {
    expect(STATION_IDS).toEqual([5, 15, 25, 35]);
    expect(UTILITY_IDS).toEqual([12, 28]);
    expect(PURCHASABLE_TILE_IDS).toHaveLength(28);
    for (const stationId of STATION_IDS) {
      const tile = getTileById(stationId);
      expect(tile.type).toBe('station');
      expect(tile.price).toBe(200);
      expect(tile.rents).toEqual([25, 50, 100, 200, 0, 0]);
    }
    expect(getTileById(4).taxType).toBe('income');
    expect(getTileById(38).taxType).toBe('luxury');
    expect(COLOR_GROUP_TILES.brown).toEqual([1, 3]);
    expect(COLOR_GROUP_TILES.dark_blue).toEqual([37, 39]);
    expect(Object.keys(COLOR_GROUP_LABELS)).toHaveLength(8);
  });
});

describe('cardsData', () => {
  it('defines 16 Chance and 16 Community Chest cards with exact effects', () => {
    expect(CHANCE_CARDS).toHaveLength(16);
    expect(COMMUNITY_CARDS).toHaveLength(16);

    expect(getCardById('chance', 1).effect).toEqual({ kind: 'move_to', tileId: 0, collectGoIfPassed: true });
    expect(getCardById('chance', 2).effect).toEqual({ kind: 'move_to', tileId: 24, collectGoIfPassed: true });
    expect(getCardById('chance', 3).effect).toEqual({ kind: 'move_to', tileId: 11, collectGoIfPassed: true });
    expect(getCardById('chance', 4).effect).toEqual({ kind: 'move_nearest_utility' });
    expect(getCardById('chance', 5).effect).toEqual({ kind: 'move_nearest_station' });
    expect(getCardById('chance', 6).effect).toEqual({ kind: 'move_nearest_station' });
    expect(getCardById('chance', 7).effect).toEqual({ kind: 'gain_cash', amount: 50 });
    expect(getCardById('chance', 8).effect).toEqual({ kind: 'get_out_of_jail' });
    expect(getCardById('chance', 9).effect).toEqual({ kind: 'move_back', steps: 3 });
    expect(getCardById('chance', 10).effect).toEqual({ kind: 'go_to_jail' });
    expect(getCardById('chance', 11).effect).toEqual({ kind: 'repairs', perHouse: 25, perHotel: 100 });
    expect(getCardById('chance', 12).effect).toEqual({ kind: 'pay_bank', amount: 15 });
    expect(getCardById('chance', 13).effect).toEqual({ kind: 'move_to', tileId: 5, collectGoIfPassed: true });
    expect(getCardById('chance', 14).effect).toEqual({ kind: 'move_to', tileId: 39, collectGoIfPassed: true });
    expect(getCardById('chance', 15).effect).toEqual({ kind: 'pay_opponent', amount: 50 });
    expect(getCardById('chance', 16).effect).toEqual({ kind: 'gain_cash', amount: 150 });

    expect(getCardById('community', 1).effect).toEqual({ kind: 'move_to', tileId: 0, collectGoIfPassed: true });
    expect(getCardById('community', 2).effect).toEqual({ kind: 'gain_cash', amount: 200 });
    expect(getCardById('community', 3).effect).toEqual({ kind: 'pay_bank', amount: 50 });
    expect(getCardById('community', 4).effect).toEqual({ kind: 'gain_cash', amount: 50 });
    expect(getCardById('community', 5).effect).toEqual({ kind: 'get_out_of_jail' });
    expect(getCardById('community', 6).effect).toEqual({ kind: 'go_to_jail' });
    expect(getCardById('community', 7).effect).toEqual({ kind: 'gain_cash', amount: 100 });
    expect(getCardById('community', 8).effect).toEqual({ kind: 'gain_cash', amount: 20 });
    expect(getCardById('community', 9).effect).toEqual({ kind: 'collect_from_opponent', amount: 10 });
    expect(getCardById('community', 10).effect).toEqual({ kind: 'gain_cash', amount: 100 });
    expect(getCardById('community', 11).effect).toEqual({ kind: 'pay_bank', amount: 100 });
    expect(getCardById('community', 12).effect).toEqual({ kind: 'pay_bank', amount: 50 });
    expect(getCardById('community', 13).effect).toEqual({ kind: 'gain_cash', amount: 25 });
    expect(getCardById('community', 14).effect).toEqual({ kind: 'repairs', perHouse: 40, perHotel: 115 });
    expect(getCardById('community', 15).effect).toEqual({ kind: 'gain_cash', amount: 10 });
    expect(getCardById('community', 16).effect).toEqual({ kind: 'gain_cash', amount: 100 });

    for (const card of [...CHANCE_CARDS, ...COMMUNITY_CARDS]) {
      expect(card.title.trim().length).toBeGreaterThan(0);
      expect(card.text.trim().length).toBeGreaterThan(0);
    }
    expect(() => getCardById('chance', 17)).toThrow(RangeError);
  });

  it('shuffles cards as a permutation of 1..16 deterministically with custom rng', () => {
    const shuffled = createShuffledDeck(() => 0);
    expect(shuffled).toHaveLength(16);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
    expect(shuffled).not.toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
  });
});

describe('tokensData', () => {
  it('defines 6 tokens and 6 player colors', () => {
    expect(TOKENS).toHaveLength(6);
    expect(PLAYER_COLORS).toHaveLength(6);
    expect(getTokenName('car')).toBe('Xe hơi');
    expect(getTokenName('wheelbarrow')).toBe('Xe cút kít');
  });
});

describe('soundEngine', () => {
  it('is a safe no-op when AudioContext is unavailable', () => {
    expect(() => {
      soundEngine.unlock();
      soundEngine.setEnabled(false);
      expect(soundEngine.isEnabled()).toBe(false);
      soundEngine.setEnabled(true);
      expect(soundEngine.isEnabled()).toBe(true);
      soundEngine.playDiceShake();
      soundEngine.playStep(2);
      soundEngine.playGain();
      soundEngine.playPay();
      soundEngine.playJail();
      soundEngine.playCardFlip();
      soundEngine.playBuild();
      soundEngine.playVictory();
      soundEngine.play('dice');
      soundEngine.play('step');
      soundEngine.play('gain');
      soundEngine.play('pay');
      soundEngine.play('jail');
      soundEngine.play('card');
      soundEngine.play('build');
      soundEngine.play('victory');
    }).not.toThrow();
  });
});

describe('gameStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('saves, loads, and clears a valid GameState', () => {
    expect(STORAGE_KEY).toBe('co-ty-phu-tabletop:v3');
    const state = makeValidGameState();
    expect(saveGameState(state)).toBe(true);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeTruthy();
    expect(loadGameState()).toEqual(state);

    const buildState: GameState = { ...state, phase: 'AWAIT_BUILD_DECISION', activeTileId: 1 };
    expect(saveGameState(buildState)).toBe(true);
    expect(loadGameState()).toEqual(buildState);

    clearGameState();
    expect(loadGameState()).toBeNull();
  });

  it('returns null for corrupted JSON or invalid schemas', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not valid json');
    expect(loadGameState()).toBeNull();

    const wrongVersion = { ...makeValidGameState(), version: 2 };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(wrongVersion));
    expect(loadGameState()).toBeNull();

    const wrongPhase = { ...makeValidGameState(), phase: 'BOGUS' };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(wrongPhase));
    expect(loadGameState()).toBeNull();

    const missingProp = makeValidGameState();
    delete missingProp.properties[39];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(missingProp));
    expect(loadGameState()).toBeNull();

    const badDice = { ...makeValidGameState(), dice: [1, 2, 3] };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(badDice));
    expect(loadGameState()).toBeNull();
  });

  it('persists sound preference and defaults to true', () => {
    expect(loadSoundPref()).toBe(true);
    saveSoundPref(false);
    expect(loadSoundPref()).toBe(false);
    saveSoundPref(true);
    expect(loadSoundPref()).toBe(true);

    window.localStorage.setItem(PREFS_KEY, 'corrupt');
    expect(loadSoundPref()).toBe(true);
  });

  it('automatically removes legacy v1 and v2 save keys on load and returns null', () => {
    window.localStorage.setItem('co-ty-phu-tabletop:v1', JSON.stringify(makeValidGameState()));
    window.localStorage.setItem('co-ty-phu-tabletop:v2', JSON.stringify(makeValidGameState()));
    expect(loadGameState()).toBeNull();
    expect(window.localStorage.getItem('co-ty-phu-tabletop:v1')).toBeNull();
    expect(window.localStorage.getItem('co-ty-phu-tabletop:v2')).toBeNull();
  });
});
