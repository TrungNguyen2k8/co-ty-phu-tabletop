export type PlayerId = 'p1' | 'p2';
export type ColorGroup =
  | 'brown' | 'light_blue' | 'teal' | 'magenta'
  | 'orange_red' | 'yellow' | 'sky_blue' | 'dark_blue';

export type TileType =
  | 'go' | 'property' | 'station' | 'utility'
  | 'chance' | 'community' | 'tax' | 'jail'
  | 'free_parking' | 'go_to_jail';

export type TokenId = 'car' | 'hat' | 'ship' | 'dog' | 'boot' | 'wheelbarrow';

export type SoundCue = 'dice' | 'step' | 'gain' | 'pay' | 'jail' | 'card' | 'build' | 'victory';

export interface TokenDefinition {
  id: TokenId;
  name: string;
}

export interface BoardTile {
  id: number; // 0..39 clockwise from Bottom-Right
  name: string;
  type: TileType;
  colorGroup?: ColorGroup;
  colorHex?: string;
  price?: number;
  rents?: readonly [number, number, number, number, number, number]; // [empty, 1H, 2H, 3H, 4H, Hotel]
  houseCost?: number;
  sellValue?: number; // Math.floor(price / 2)
  taxType?: 'income' | 'luxury';
}

export type CardDeck = 'chance' | 'community';

export type CardEffect =
  | { kind: 'move_to'; tileId: number; collectGoIfPassed: boolean }
  | { kind: 'move_nearest_utility' }
  | { kind: 'move_nearest_station' }
  | { kind: 'move_back'; steps: number }
  | { kind: 'go_to_jail' }
  | { kind: 'get_out_of_jail' }
  | { kind: 'gain_cash'; amount: number }
  | { kind: 'pay_bank'; amount: number }
  | { kind: 'repairs'; perHouse: number; perHotel: number }
  | { kind: 'pay_opponent'; amount: number }
  | { kind: 'collect_from_opponent'; amount: number };

export interface CardDefinition {
  id: number; // 1..16
  deck: CardDeck;
  title: string;
  text: string;
  effect: CardEffect;
}

export type GamePhase =
  | 'SETUP'
  | 'JAIL_DECISION'
  | 'AWAIT_ROLL'
  | 'AWAIT_BUY_DECISION'
  | 'AWAIT_BUILD_DECISION'
  | 'CARD_DISPLAY'
  | 'AWAIT_UTILITY_CARD_ROLL'
  | 'TAX_CHOICE'
  | 'DEBT_RESOLUTION'
  | 'TRADE_COMPOSE'
  | 'TRADE_REVIEW'
  | 'AWAIT_END_TURN'
  | 'GAME_OVER';

export interface PlayerSetupInput {
  name: string;
  tokenId: TokenId;
  color: string;
}

export interface SetupConfig {
  startingCash: 1500 | 2000;
  p1: PlayerSetupInput;
  p2: PlayerSetupInput;
}

export interface PlayerState {
  id: PlayerId;
  name: string;
  tokenId: TokenId;
  color: string;
  cash: number;
  position: number; // 0..39
  inJail: boolean;
  jailTurns: number; // 0..3
  jailCards: CardDeck[];
  bankrupt: boolean;
}

export interface PropertyOwnership {
  owner: PlayerId | null;
  houses: 0 | 1 | 2 | 3 | 4 | 5; // 5 = Hotel
}

export interface TradeProposal {
  fromId: PlayerId;
  toId: PlayerId;
  offerCash: number;
  requestCash: number;
  offerTileIds: number[];
  requestTileIds: number[];
  offerJailCards: number;
  requestJailCards: number;
  returnPhase: GamePhase;
}

export interface DebtState {
  debtorId: PlayerId;
  creditorId: PlayerId | 'bank';
  amount: number;
  reason: string;
  returnPhase: GamePhase;
  pendingMoveSteps?: number;
}

export interface MovementTrace {
  seq: number;
  playerId: PlayerId;
  path: number[];
  instant?: boolean;
  /** True when the pawn should walk `path` to Tile 30 first, pause, then fly to Jail (Tile 10). */
  thenJail?: boolean;
}

export interface CashEvent {
  id: number;
  playerId: PlayerId;
  delta: number;
  label: string;
  tileId?: number;
  trigger?: 'pass_go' | 'landing' | 'immediate';
}

export interface BoardEffectPopup {
  id: number;
  playerId: PlayerId;
  tileId: number;
  text: string;
  tone: 'loss' | 'gain' | 'jail';
}

export interface LogEntry {
  id: number;
  turn: number;
  text: string;
}

export interface GameState {
  version: 1;
  turn: number;
  phase: GamePhase;
  currentPlayerId: PlayerId;
  players: Record<PlayerId, PlayerState>;
  properties: Record<number, PropertyOwnership>;
  chanceDeck: number[];
  communityDeck: number[];
  dice: [number, number];
  rollSeq: number;
  consecutiveDoubles: number;
  canRollAgain: boolean;
  activeCard: { deck: CardDeck; cardId: number } | null;
  activeTileId: number | null;
  trade: TradeProposal | null;
  pendingDebt: DebtState | null;
  lastMovement: MovementTrace | null;
  cashEvents: CashEvent[];
  nextEventId: number;
  logs: LogEntry[];
  winnerId: PlayerId | null;
}

export type GameAction =
  | { type: 'START_GAME'; config: SetupConfig; rng?: () => number }
  | { type: 'RESET_TO_SETUP' }
  | { type: 'ROLL_DICE'; dice?: [number, number] }
  | { type: 'JAIL_PAY_FINE' }
  | { type: 'JAIL_USE_CARD' }
  | { type: 'JAIL_ROLL_DOUBLES'; dice?: [number, number] }
  | { type: 'BUY_PROPERTY' }
  | { type: 'SKIP_BUY' }
  | { type: 'APPLY_ACTIVE_CARD' }
  | { type: 'ROLL_UTILITY_CARD_DICE'; dice?: [number, number] }
  | { type: 'CHOOSE_INCOME_TAX'; mode: 'percent10' | 'flat200' }
  | { type: 'BUILD_CURRENT_TILE' }
  | { type: 'SKIP_BUILD' }
  | { type: 'SELL_HOUSE'; playerId: PlayerId; tileId: number }
  | { type: 'SELL_PROPERTY'; playerId: PlayerId; tileId: number }
  | { type: 'OPEN_TRADE'; fromId: PlayerId }
  | { type: 'CANCEL_TRADE' }
  | { type: 'SUBMIT_TRADE'; proposal: Omit<TradeProposal, 'returnPhase'> }
  | { type: 'RESPOND_TRADE'; accept: boolean }
  | { type: 'PAY_DEBT' }
  | { type: 'DECLARE_BANKRUPTCY'; playerId: PlayerId }
  | { type: 'END_TURN' }
  | { type: 'HYDRATE_STATE'; state: GameState };
