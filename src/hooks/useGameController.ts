import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { getTileById } from '../data/boardData';
import { createInitialSetupState, gameReducer } from '../engine/gameEngine';
import {
  clearGameState,
  loadGameState,
  loadSoundPref,
  saveGameState,
  saveSoundPref,
} from '../storage/gameStorage';
import type {
  BoardEffectPopup,
  CashEvent,
  GameAction,
  GamePhase,
  GameState,
  PlayerId,
  SetupConfig,
} from '../types/game';

const DICE_ROLL_MS = 520;
const STEP_MS = 140;
const JAIL_PAUSE_MS = 480;
const JAIL_FLIGHT_MS = 420;
const CASH_EVENT_MS = 1600;
const BOARD_POPUP_MS = 1500;

const BUILD_AUDIO_ACTIONS = new Set<GameAction['type']>([
  'BUILD_CURRENT_TILE',
  'SELL_HOUSE',
  'SELL_PROPERTY',
]);

function initGameState(): GameState {
  const saved = loadGameState();
  if (saved && saved.phase !== 'SETUP') {
    return saved;
  }
  return createInitialSetupState();
}

function getMaxEventId(events: CashEvent[]): number {
  let maxId = 0;
  for (const ev of events) {
    if (ev.id > maxId) maxId = ev.id;
  }
  return maxId;
}

export interface GameController {
  state: GameState;
  displayPositions: Record<PlayerId, number>;
  displayCash: Record<PlayerId, number>;
  displayInJail: Record<PlayerId, boolean>;
  jailFlightPlayerId: PlayerId | null;
  boardPopups: BoardEffectPopup[];
  isDiceRolling: boolean;
  isAnimatingMove: boolean;
  canRollDice: boolean;
  dicePrompt: string;
  floatingCashEventsByPlayer: Record<PlayerId, CashEvent[]>;
  inspectedTileId: number | null;
  soundEnabled: boolean;
  isFullscreen: boolean;
  showConfirmNewGame: boolean;
  startGame: (config: SetupConfig) => void;
  dispatch: (action: GameAction) => void;
  requestRollDice: () => void;
  requestJailRoll: () => void;
  requestUtilityCardRoll: () => void;
  handleCenterDiceRoll: () => void;
  inspectTile: (tileId: number) => void;
  closeInspectedTile: () => void;
  toggleSound: () => void;
  toggleFullscreen: () => void;
  requestNewGame: () => void;
  cancelNewGame: () => void;
  confirmNewGame: () => void;
}

export function useGameController(): GameController {
  const [state, rawDispatch] = useReducer(gameReducer, undefined, initGameState);

  const [displayPositions, setDisplayPositions] = useState<Record<PlayerId, number>>(() => ({
    p1: state.players.p1.position,
    p2: state.players.p2.position,
  }));
  const [displayCash, setDisplayCash] = useState<Record<PlayerId, number>>(() => ({
    p1: state.players.p1.cash,
    p2: state.players.p2.cash,
  }));
  const [displayInJail, setDisplayInJail] = useState<Record<PlayerId, boolean>>(() => ({
    p1: state.players.p1.inJail,
    p2: state.players.p2.inJail,
  }));
  const [jailFlightPlayerId, setJailFlightPlayerId] = useState<PlayerId | null>(null);
  const [boardPopups, setBoardPopups] = useState<BoardEffectPopup[]>([]);
  const [isDiceRolling, setIsDiceRolling] = useState(false);
  const [isAnimatingMove, setIsAnimatingMove] = useState(false);
  const [floatingCashEventsByPlayer, setFloatingCashEventsByPlayer] = useState<
    Record<PlayerId, CashEvent[]>
  >({ p1: [], p2: [] });
  const [inspectedTileId, setInspectedTileId] = useState<number | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundPref());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false,
  );
  const [showConfirmNewGame, setShowConfirmNewGame] = useState(false);

  const stateRef = useRef<GameState>(state);
  stateRef.current = state;

  const diceTimerRef = useRef<number | null>(null);
  const moveTimerRef = useRef<number | null>(null);
  const cashTimersRef = useRef<Set<number>>(new Set());
  const boardPopupTimersRef = useRef<Set<number>>(new Set());
  const nextPopupIdRef = useRef(1);

  const pendingPassGoRef = useRef<CashEvent[]>([]);
  const pendingLandingRef = useRef<CashEvent[]>([]);

  const isDiceRollingRef = useRef(false);
  const isAnimatingMoveRef = useRef(false);
  const lastMovementSeqRef = useRef<number>(state.lastMovement?.seq ?? 0);
  const lastProcessedEventIdRef = useRef<number>(getMaxEventId(state.cashEvents));
  const prevPhaseRef = useRef<GamePhase>(state.phase);

  const clearDiceTimer = useCallback(() => {
    if (diceTimerRef.current !== null) {
      window.clearTimeout(diceTimerRef.current);
      diceTimerRef.current = null;
    }
  }, []);

  const clearMoveTimer = useCallback(() => {
    if (moveTimerRef.current !== null) {
      window.clearTimeout(moveTimerRef.current);
      moveTimerRef.current = null;
    }
  }, []);

  const clearCashTimers = useCallback(() => {
    cashTimersRef.current.forEach((timerId) => {
      window.clearTimeout(timerId);
    });
    cashTimersRef.current.clear();
  }, []);

  const clearBoardPopupTimers = useCallback(() => {
    boardPopupTimersRef.current.forEach((timerId) => {
      window.clearTimeout(timerId);
    });
    boardPopupTimersRef.current.clear();
  }, []);

  const spawnBoardPopup = useCallback(
    (playerId: PlayerId, tileId: number, text: string, tone: BoardEffectPopup['tone']) => {
      const id = nextPopupIdRef.current;
      nextPopupIdRef.current += 1;
      const popup: BoardEffectPopup = { id, playerId, tileId, text, tone };
      setBoardPopups((prev) => [...prev, popup]);

      const timerId = window.setTimeout(() => {
        boardPopupTimersRef.current.delete(timerId);
        setBoardPopups((prev) => prev.filter((item) => item.id !== id));
      }, BOARD_POPUP_MS);
      boardPopupTimersRef.current.add(timerId);
    },
    [],
  );

  const flushCashEvents = useCallback(
    (events: CashEvent[]) => {
      if (events.length === 0) return;

      const hasGain = events.some((ev) => ev.delta > 0);
      const hasLoss = events.some((ev) => ev.delta < 0);
      if (hasGain) soundEngine.playGain();
      if (hasLoss) soundEngine.playPay();

      let p1Delta = 0;
      let p2Delta = 0;
      for (const ev of events) {
        if (ev.playerId === 'p1') p1Delta += ev.delta;
        else p2Delta += ev.delta;
      }
      if (p1Delta !== 0 || p2Delta !== 0) {
        setDisplayCash((prev) => ({
          p1: prev.p1 + p1Delta,
          p2: prev.p2 + p2Delta,
        }));
      }

      setFloatingCashEventsByPlayer((prev) => {
        const next: Record<PlayerId, CashEvent[]> = {
          p1: [...prev.p1],
          p2: [...prev.p2],
        };
        for (const ev of events) {
          next[ev.playerId].push(ev);
        }
        return next;
      });

      const newIds = new Set(events.map((ev) => ev.id));
      const timerId = window.setTimeout(() => {
        cashTimersRef.current.delete(timerId);
        setFloatingCashEventsByPlayer((prev) => ({
          p1: prev.p1.filter((ev) => !newIds.has(ev.id)),
          p2: prev.p2.filter((ev) => !newIds.has(ev.id)),
        }));
      }, CASH_EVENT_MS);
      cashTimersRef.current.add(timerId);

      // Show on-pawn floating popup on the board for landing deductions & pass-GO bonuses
      for (const ev of events) {
        if (ev.tileId === undefined) continue;
        if (ev.trigger === 'landing' && ev.delta < 0) {
          spawnBoardPopup(ev.playerId, ev.tileId, `-$${Math.abs(ev.delta)}`, 'loss');
        } else if (ev.trigger === 'pass_go' && ev.delta > 0) {
          spawnBoardPopup(ev.playerId, ev.tileId, `+$${ev.delta}`, 'gain');
        }
      }
    },
    [spawnBoardPopup],
  );

  // Cleanup all timers on unmount
  useEffect(() => {
    return () => {
      clearDiceTimer();
      clearMoveTimer();
      clearCashTimers();
      clearBoardPopupTimers();
    };
  }, [clearDiceTimer, clearMoveTimer, clearCashTimers, clearBoardPopupTimers]);

  // Sync sound preference to Audio engine
  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Unlock AudioContext on first user interaction
  useEffect(() => {
    const handleFirstPointer = () => {
      soundEngine.unlock();
    };
    window.addEventListener('pointerdown', handleFirstPointer, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstPointer);
    };
  }, []);

  // Track fullscreen state safely
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Auto-save active games to localStorage
  useEffect(() => {
    if (state.phase !== 'SETUP') {
      saveGameState(state);
    }
  }, [state]);

  // Close transient overlays when returning to setup or ending game
  useEffect(() => {
    if (state.phase === 'SETUP' || state.phase === 'GAME_OVER') {
      setInspectedTileId(null);
      setShowConfirmNewGame(false);
    }
  }, [state.phase]);

  // Phase transition audio cues (card flip, victory)
  useEffect(() => {
    if (prevPhaseRef.current !== state.phase) {
      if (state.phase === 'CARD_DISPLAY') {
        soundEngine.playCardFlip();
      } else if (state.phase === 'GAME_OVER') {
        soundEngine.playVictory();
      }
      prevPhaseRef.current = state.phase;
    }
  }, [state.phase]);

  // Unified state sync: coordinates pawn hopping, GO bonus timing, deferred landing cash, and 2-stage Go-To-Jail
  useEffect(() => {
    const newEvents = state.cashEvents.filter((ev) => ev.id > lastProcessedEventIdRef.current);
    if (newEvents.length > 0) {
      lastProcessedEventIdRef.current = getMaxEventId(newEvents);
    }

    const movement = state.lastMovement;
    const isNewMovement = Boolean(movement && movement.seq !== lastMovementSeqRef.current);
    const isWalk = Boolean(
      isNewMovement && movement && !movement.instant && movement.path.length > 0,
    );

    if (newEvents.length > 0) {
      if (isWalk || isAnimatingMoveRef.current) {
        const immediateEvents: CashEvent[] = [];
        for (const ev of newEvents) {
          if (ev.trigger === 'pass_go') {
            pendingPassGoRef.current.push(ev);
          } else if (ev.trigger === 'landing') {
            pendingLandingRef.current.push(ev);
          } else {
            immediateEvents.push(ev);
          }
        }
        flushCashEvents(immediateEvents);
      } else {
        flushCashEvents(newEvents);
      }
    }

    if (isNewMovement && movement) {
      lastMovementSeqRef.current = movement.seq;
      clearMoveTimer();

      if (movement.instant || movement.path.length === 0) {
        const targetPos =
          movement.path.length > 0
            ? movement.path[movement.path.length - 1]
            : state.players[movement.playerId].position;
        setJailFlightPlayerId(null);
        setDisplayPositions((prev) => ({
          ...prev,
          [movement.playerId]: targetPos,
        }));
        setDisplayCash({
          p1: state.players.p1.cash,
          p2: state.players.p2.cash,
        });
        setDisplayInJail({
          p1: state.players.p1.inJail,
          p2: state.players.p2.inJail,
        });
        if (movement.instant) {
          soundEngine.playJail();
          if (state.players[movement.playerId].inJail) {
            spawnBoardPopup(movement.playerId, 10, 'VÀO TÙ!', 'jail');
          }
        }
        isAnimatingMoveRef.current = false;
        setIsAnimatingMove(false);
        return;
      }

      const { playerId, path, thenJail } = movement;
      isAnimatingMoveRef.current = true;
      setIsAnimatingMove(true);

      let stepIndex = 0;

      const finishMoveSync = () => {
        const latest = stateRef.current;
        isAnimatingMoveRef.current = false;
        setIsAnimatingMove(false);
        setJailFlightPlayerId(null);
        setDisplayCash({
          p1: latest.players.p1.cash,
          p2: latest.players.p2.cash,
        });
        setDisplayInJail({
          p1: latest.players.p1.inJail,
          p2: latest.players.p2.inJail,
        });
      };

      const advanceStep = () => {
        const nextTile = path[stepIndex];
        setDisplayPositions((prev) => ({
          ...prev,
          [playerId]: nextTile,
        }));
        soundEngine.playStep(stepIndex);

        if (nextTile === 0 && pendingPassGoRef.current.length > 0) {
          const goEvents = pendingPassGoRef.current;
          pendingPassGoRef.current = [];
          flushCashEvents(goEvents);
        }

        stepIndex += 1;

        if (stepIndex < path.length) {
          moveTimerRef.current = window.setTimeout(advanceStep, STEP_MS);
          return;
        }

        const landingTile = path[path.length - 1];

        if (thenJail) {
          if (pendingPassGoRef.current.length > 0) {
            const goEvents = pendingPassGoRef.current;
            pendingPassGoRef.current = [];
            flushCashEvents(goEvents);
          }
          // Pause clearly on Tile 30 ("VÀO TÙ") before flying into Jail cell (Tile 10)
          spawnBoardPopup(playerId, landingTile, 'VÀO TÙ!', 'jail');
          moveTimerRef.current = window.setTimeout(() => {
            soundEngine.playJail();
            setJailFlightPlayerId(playerId);
            setDisplayPositions((prev) => ({
              ...prev,
              [playerId]: 10,
            }));
            setDisplayInJail((prev) => ({
              ...prev,
              [playerId]: true,
            }));

            moveTimerRef.current = window.setTimeout(() => {
              moveTimerRef.current = null;
              finishMoveSync();
            }, JAIL_FLIGHT_MS);
          }, JAIL_PAUSE_MS);
          return;
        }

        // Normal landing: brief pause on destination tile before deducting rent/tax & opening overlays
        moveTimerRef.current = window.setTimeout(() => {
          moveTimerRef.current = null;
          if (pendingPassGoRef.current.length > 0) {
            const goEvents = pendingPassGoRef.current;
            pendingPassGoRef.current = [];
            flushCashEvents(goEvents);
          }
          if (pendingLandingRef.current.length > 0) {
            const landEvents = pendingLandingRef.current;
            pendingLandingRef.current = [];
            flushCashEvents(landEvents);
          }
          const latest = stateRef.current;
          if (
            latest.phase === 'DEBT_RESOLUTION' &&
            latest.pendingDebt?.debtorId === playerId
          ) {
            soundEngine.playPay();
            spawnBoardPopup(playerId, landingTile, `Nợ $${latest.pendingDebt.amount}`, 'loss');
          }
          finishMoveSync();
        }, STEP_MS);
      };

      advanceStep();
      return;
    }

    if (!isAnimatingMoveRef.current) {
      setDisplayPositions({
        p1: state.players.p1.position,
        p2: state.players.p2.position,
      });
      setDisplayCash({
        p1: state.players.p1.cash,
        p2: state.players.p2.cash,
      });
      setDisplayInJail({
        p1: state.players.p1.inJail,
        p2: state.players.p2.inJail,
      });
    }
  }, [state, clearMoveTimer, flushCashEvents, spawnBoardPopup]);

  const dispatch = useCallback((action: GameAction) => {
    soundEngine.unlock();
    if (BUILD_AUDIO_ACTIONS.has(action.type)) {
      soundEngine.playBuild();
    }
    rawDispatch(action);
  }, []);

  const scheduleDiceAction = useCallback(
    (
      action: Extract<
        GameAction,
        { type: 'ROLL_DICE' | 'JAIL_ROLL_DOUBLES' | 'ROLL_UTILITY_CARD_DICE' }
      >,
    ) => {
      if (isDiceRollingRef.current || isAnimatingMoveRef.current) return;

      const currentPlayer = state.players[state.currentPlayerId];
      if (action.type === 'ROLL_DICE' && (state.phase !== 'AWAIT_ROLL' || currentPlayer.inJail)) {
        return;
      }
      if (
        action.type === 'JAIL_ROLL_DOUBLES' &&
        (state.phase !== 'JAIL_DECISION' || !currentPlayer.inJail)
      ) {
        return;
      }
      if (action.type === 'ROLL_UTILITY_CARD_DICE' && state.phase !== 'AWAIT_UTILITY_CARD_ROLL') {
        return;
      }

      soundEngine.unlock();
      soundEngine.playDiceShake();

      clearDiceTimer();
      isDiceRollingRef.current = true;
      setIsDiceRolling(true);

      diceTimerRef.current = window.setTimeout(() => {
        diceTimerRef.current = null;
        isDiceRollingRef.current = false;
        setIsDiceRolling(false);
        rawDispatch(action);
      }, DICE_ROLL_MS);
    },
    [state.phase, state.currentPlayerId, state.players, clearDiceTimer],
  );

  const requestRollDice = useCallback(() => {
    scheduleDiceAction({ type: 'ROLL_DICE' });
  }, [scheduleDiceAction]);

  const requestJailRoll = useCallback(() => {
    scheduleDiceAction({ type: 'JAIL_ROLL_DOUBLES' });
  }, [scheduleDiceAction]);

  const requestUtilityCardRoll = useCallback(() => {
    scheduleDiceAction({ type: 'ROLL_UTILITY_CARD_DICE' });
  }, [scheduleDiceAction]);

  const handleCenterDiceRoll = useCallback(() => {
    if (state.phase === 'AWAIT_ROLL') {
      requestRollDice();
    } else if (state.phase === 'AWAIT_UTILITY_CARD_ROLL') {
      requestUtilityCardRoll();
    } else if (state.phase === 'JAIL_DECISION') {
      requestJailRoll();
    }
  }, [state.phase, requestRollDice, requestUtilityCardRoll, requestJailRoll]);

  const startGame = useCallback(
    (config: SetupConfig) => {
      soundEngine.unlock();
      clearDiceTimer();
      clearMoveTimer();
      clearCashTimers();
      clearBoardPopupTimers();
      pendingPassGoRef.current = [];
      pendingLandingRef.current = [];
      isDiceRollingRef.current = false;
      isAnimatingMoveRef.current = false;
      lastMovementSeqRef.current = 0;
      lastProcessedEventIdRef.current = 0;
      setIsDiceRolling(false);
      setIsAnimatingMove(false);
      setJailFlightPlayerId(null);
      setBoardPopups([]);
      setDisplayPositions({ p1: 0, p2: 0 });
      setDisplayCash({ p1: config.startingCash, p2: config.startingCash });
      setDisplayInJail({ p1: false, p2: false });
      setFloatingCashEventsByPlayer({ p1: [], p2: [] });
      setInspectedTileId(null);
      setShowConfirmNewGame(false);
      rawDispatch({ type: 'START_GAME', config });
    },
    [clearDiceTimer, clearMoveTimer, clearCashTimers, clearBoardPopupTimers],
  );

  const inspectTile = useCallback((tileId: number) => {
    const tile = getTileById(tileId);
    if (tile.type === 'property' || tile.type === 'station' || tile.type === 'utility') {
      setInspectedTileId(tileId);
    }
  }, []);

  const closeInspectedTile = useCallback(() => {
    setInspectedTileId(null);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      saveSoundPref(next);
      soundEngine.setEnabled(next);
      if (next) {
        soundEngine.unlock();
      }
      return next;
    });
  }, []);

  const toggleFullscreen = useCallback(() => {
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen?.()?.catch?.(() => {
          // Ignore fullscreen exit rejection.
        });
      } else {
        document.documentElement.requestFullscreen?.()?.catch?.(() => {
          // Ignore fullscreen request rejection.
        });
      }
    } catch {
      // Fullscreen API unsupported or blocked.
    }
  }, []);

  const requestNewGame = useCallback(() => {
    setShowConfirmNewGame(true);
  }, []);

  const cancelNewGame = useCallback(() => {
    setShowConfirmNewGame(false);
  }, []);

  const confirmNewGame = useCallback(() => {
    clearDiceTimer();
    clearMoveTimer();
    clearCashTimers();
    clearBoardPopupTimers();
    pendingPassGoRef.current = [];
    pendingLandingRef.current = [];
    isDiceRollingRef.current = false;
    isAnimatingMoveRef.current = false;
    lastMovementSeqRef.current = 0;
    lastProcessedEventIdRef.current = 0;
    setIsDiceRolling(false);
    setIsAnimatingMove(false);
    setJailFlightPlayerId(null);
    setBoardPopups([]);
    setDisplayPositions({ p1: 0, p2: 0 });
    setDisplayCash({ p1: 1500, p2: 1500 });
    setDisplayInJail({ p1: false, p2: false });
    setFloatingCashEventsByPlayer({ p1: [], p2: [] });
    setInspectedTileId(null);
    setShowConfirmNewGame(false);
    clearGameState();
    rawDispatch({ type: 'RESET_TO_SETUP' });
  }, [clearDiceTimer, clearMoveTimer, clearCashTimers, clearBoardPopupTimers]);

  const canRollDice =
    !isDiceRolling &&
    !isAnimatingMove &&
    !showConfirmNewGame &&
    (state.phase === 'AWAIT_ROLL' ||
      state.phase === 'AWAIT_UTILITY_CARD_ROLL' ||
      state.phase === 'JAIL_DECISION');

  let dicePrompt = 'Chạm để đổ';
  if (state.phase === 'AWAIT_UTILITY_CARD_ROLL') {
    dicePrompt = 'Đổ ×10';
  } else if (state.phase === 'JAIL_DECISION') {
    dicePrompt = 'Đổ đôi ra tù';
  } else if (state.phase === 'AWAIT_ROLL' && state.consecutiveDoubles >= 2) {
    dicePrompt = 'Đôi 2/3 — Cẩn thận!';
  } else if (state.phase === 'AWAIT_ROLL' && state.consecutiveDoubles === 1) {
    dicePrompt = 'Đổ lại (Đôi 1/3)!';
  }

  return {
    state,
    displayPositions,
    displayCash,
    displayInJail,
    jailFlightPlayerId,
    boardPopups,
    isDiceRolling,
    isAnimatingMove,
    canRollDice,
    dicePrompt,
    floatingCashEventsByPlayer,
    inspectedTileId,
    soundEnabled,
    isFullscreen,
    showConfirmNewGame,
    startGame,
    dispatch,
    requestRollDice,
    requestJailRoll,
    requestUtilityCardRoll,
    handleCenterDiceRoll,
    inspectTile,
    closeInspectedTile,
    toggleSound,
    toggleFullscreen,
    requestNewGame,
    cancelNewGame,
    confirmNewGame,
  };
}
