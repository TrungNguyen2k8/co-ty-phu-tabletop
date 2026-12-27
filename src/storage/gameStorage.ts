import { PURCHASABLE_TILE_IDS } from '../data/boardData';
import type { GamePhase, GameState, PlayerId, PlayerState, PropertyOwnership } from '../types/game';

export const STORAGE_KEY = 'co-ty-phu-tabletop:v2';
export const LEGACY_STORAGE_KEYS = ['co-ty-phu-tabletop:v1'] as const;
export const PREFS_KEY = 'co-ty-phu-tabletop:prefs:v1';

const VALID_PHASES = new Set<GamePhase>([
  'SETUP',
  'JAIL_DECISION',
  'AWAIT_ROLL',
  'AWAIT_BUY_DECISION',
  'CARD_DISPLAY',
  'AWAIT_UTILITY_CARD_ROLL',
  'TAX_CHOICE',
  'DEBT_RESOLUTION',
  'TRADE_COMPOSE',
  'TRADE_REVIEW',
  'AWAIT_END_TURN',
  'GAME_OVER',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPlayerId(value: unknown): value is PlayerId {
  return value === 'p1' || value === 'p2';
}

function isValidPlayer(value: unknown, expectedId: PlayerId): value is PlayerState {
  if (!isRecord(value)) {
    return false;
  }
  return (
    value.id === expectedId &&
    typeof value.name === 'string' &&
    typeof value.tokenId === 'string' &&
    typeof value.color === 'string' &&
    typeof value.cash === 'number' &&
    Number.isFinite(value.cash) &&
    typeof value.position === 'number' &&
    Number.isInteger(value.position) &&
    value.position >= 0 &&
    value.position <= 39 &&
    typeof value.inJail === 'boolean' &&
    typeof value.jailTurns === 'number' &&
    Number.isFinite(value.jailTurns) &&
    Array.isArray(value.jailCards) &&
    typeof value.bankrupt === 'boolean'
  );
}

function isValidPropertyOwnership(value: unknown): value is PropertyOwnership {
  if (!isRecord(value)) {
    return false;
  }
  const ownerOk = value.owner === null || isPlayerId(value.owner);
  const housesOk =
    typeof value.houses === 'number' &&
    Number.isInteger(value.houses) &&
    value.houses >= 0 &&
    value.houses <= 5;
  return ownerOk && housesOk && typeof value.mortgaged === 'boolean';
}

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'number' && Number.isFinite(item));
}

function isValidGameState(value: unknown): value is GameState {
  if (!isRecord(value)) {
    return false;
  }
  if (value.version !== 1) {
    return false;
  }
  if (typeof value.phase !== 'string' || !VALID_PHASES.has(value.phase as GamePhase)) {
    return false;
  }
  if (!isPlayerId(value.currentPlayerId)) {
    return false;
  }
  if (
    typeof value.turn !== 'number' ||
    !Number.isFinite(value.turn) ||
    typeof value.bankHouses !== 'number' ||
    !Number.isFinite(value.bankHouses) ||
    typeof value.bankHotels !== 'number' ||
    !Number.isFinite(value.bankHotels)
  ) {
    return false;
  }
  if (!isRecord(value.players)) {
    return false;
  }
  if (!isValidPlayer(value.players.p1, 'p1') || !isValidPlayer(value.players.p2, 'p2')) {
    return false;
  }
  if (!isRecord(value.properties)) {
    return false;
  }
  const propKeys = Object.keys(value.properties);
  if (propKeys.length !== PURCHASABLE_TILE_IDS.length) {
    return false;
  }
  for (const tileId of PURCHASABLE_TILE_IDS) {
    if (!isValidPropertyOwnership(value.properties[String(tileId)])) {
      return false;
    }
  }
  if (!isNumberArray(value.chanceDeck) || !isNumberArray(value.communityDeck)) {
    return false;
  }
  if (
    !Array.isArray(value.dice) ||
    value.dice.length !== 2 ||
    typeof value.dice[0] !== 'number' ||
    !Number.isFinite(value.dice[0]) ||
    typeof value.dice[1] !== 'number' ||
    !Number.isFinite(value.dice[1])
  ) {
    return false;
  }
  return true;
}

export function saveGameState(state: GameState): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadGameState(): GameState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      window.localStorage.removeItem(legacyKey);
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    return isValidGameState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function clearGameState(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.removeItem(STORAGE_KEY);
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      window.localStorage.removeItem(legacyKey);
    }
  } catch {
    // Ignore storage errors.
  }
}

export function saveSoundPref(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(PREFS_KEY, JSON.stringify({ soundEnabled: enabled }));
  } catch {
    // Ignore storage errors.
  }
}

export function loadSoundPref(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return true;
    }
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) {
      return true;
    }
    const parsed: unknown = JSON.parse(raw);
    if (isRecord(parsed) && typeof parsed.soundEnabled === 'boolean') {
      return parsed.soundEnabled;
    }
    return true;
  } catch {
    return true;
  }
}
