import { useEffect, useState } from 'react';
import { getTileById } from '../../data/boardData';
import { getOwnedTileIds, hasCompleteColorGroup } from '../../engine/selectors';
import { useRotatedDragScroll } from '../../hooks/useRotatedDragScroll';
import type { CashEvent, GameAction, GameState, PlayerId } from '../../types/game';
import {
  BuildIcon,
  ElectricSvg,
  HotelSvg,
  HouseSvg,
  JailCardIcon,
  StationSvg,
  TokenSvg,
  TradeIcon,
  WaterSvg,
} from '../icons/GameIcons';
import { BuildDecisionOverlay } from './BuildDecisionOverlay';
import { BuyDecisionOverlay } from './BuyDecisionOverlay';
import { CardOverlay } from './CardOverlay';
import { ConfirmNewGameOverlay } from './ConfirmNewGameOverlay';
import { DebtOverlay } from './DebtOverlay';
import { JailOverlay } from './JailOverlay';
import { PropertyManagerOverlay } from './PropertyManagerOverlay';
import { TaxChoiceOverlay } from './TaxChoiceOverlay';
import { TradeOverlay } from './TradeOverlay';
import { TradeReviewOverlay } from './TradeReviewOverlay';
import { formatCash, getShortTileName, getTileBandColor, sortOwnedTileIds } from './panelUtils';
import './panel.css';

export interface PlayerPanelProps {
  playerId: PlayerId;
  state: GameState;
  /** Displayed cash synced to pawn landing animation */
  displayCash?: number;
  /** Displayed jail badge synced to 2-stage Go-To-Jail animation */
  displayInJail?: boolean;
  /** Delays landing overlays (buy/card/tax/debt) while pawn is animating step-by-step */
  isAnimatingMove: boolean;
  isDiceRolling: boolean;
  /** Active floating cash events belonging to this player */
  floatingCashEvents: CashEvent[];
  /** Show new game confirmation inside this player's panel */
  showConfirmNewGame: boolean;
  onConfirmNewGame: () => void;
  onCancelNewGame: () => void;
  onDispatch: (action: GameAction) => void;
  onInspectTile: (tileId: number) => void;
  onRollDiceRequest: () => void;
  onRollUtilityCardRequest: () => void;
  onJailRollRequest: () => void;
}

export function PlayerPanel({
  playerId,
  state,
  displayCash,
  displayInJail,
  isAnimatingMove,
  isDiceRolling,
  floatingCashEvents,
  showConfirmNewGame,
  onConfirmNewGame,
  onCancelNewGame,
  onDispatch,
  onInspectTile,
  onRollDiceRequest,
  onRollUtilityCardRequest,
  onJailRollRequest,
}: PlayerPanelProps) {
  const [showPropertyManager, setShowPropertyManager] = useState(false);
  const propsScrollRef = useRotatedDragScroll<HTMLDivElement>(playerId);

  const player = state.players[playerId];
  const shownCash = displayCash ?? player.cash;
  const shownInJail = displayInJail ?? player.inJail;
  const { phase, trade, pendingDebt } = state;

  // Determine urgency / interactivity for this rotated cockpit
  let isActive = false;
  let badgeText = 'CHỜ ĐỐI THỦ';
  let badgeClass = 'pp-status-badge';

  if (phase === 'SETUP' || phase === 'GAME_OVER') {
    isActive = false;
    badgeText = phase === 'GAME_OVER' ? 'KẾT THÚC' : 'CHUẨN BỊ';
  } else if (phase === 'TRADE_REVIEW' && trade) {
    isActive = trade.toId === playerId;
    badgeText = isActive ? 'DUYỆT GIAO DỊCH' : 'CHỜ DUYỆT';
    if (isActive) badgeClass = 'pp-status-badge pp-status-badge--urgent';
  } else if (phase === 'TRADE_COMPOSE' && trade) {
    isActive = trade.fromId === playerId;
    badgeText = isActive ? 'ĐANG GIAO DỊCH' : 'CHỜ ĐỐI THỦ';
    if (isActive) badgeClass = 'pp-status-badge pp-status-badge--turn';
  } else if (phase === 'DEBT_RESOLUTION' && pendingDebt) {
    isActive = pendingDebt.debtorId === playerId;
    badgeText = isActive ? 'CẦN THANH TOÁN' : 'CHỜ THANH TOÁN';
    if (isActive) badgeClass = 'pp-status-badge pp-status-badge--debt';
  } else {
    isActive = state.currentPlayerId === playerId;
    badgeText = isActive ? 'LƯỢT CỦA BẠN' : 'CHỜ LƯỢT';
    if (isActive) badgeClass = 'pp-status-badge pp-status-badge--turn';
  }

  // Close property manager automatically if player loses control or enters exclusive overlay phase
  useEffect(() => {
    const blockedPhase =
      phase === 'TRADE_COMPOSE' ||
      phase === 'TRADE_REVIEW' ||
      phase === 'CARD_DISPLAY' ||
      phase === 'GAME_OVER' ||
      phase === 'SETUP';
    if (!isActive || blockedPhase) {
      setShowPropertyManager(false);
    }
  }, [isActive, phase]);

  const ownedTileIds = sortOwnedTileIds(getOwnedTileIds(state, playerId));
  const latestLog = state.logs.length > 0 ? state.logs[state.logs.length - 1] : null;
  const isTurnOwner = state.currentPlayerId === playerId;

  const canOpenTools =
    isActive &&
    !isAnimatingMove &&
    !isDiceRolling &&
    (phase === 'AWAIT_ROLL' ||
      phase === 'JAIL_DECISION' ||
      phase === 'AWAIT_END_TURN' ||
      phase === 'DEBT_RESOLUTION');

  // Determine which in-panel overlay is shown (strictly inside .player-stage!)
  const renderOverlay = () => {
    if (showConfirmNewGame) {
      return (
        <ConfirmNewGameOverlay onConfirm={onConfirmNewGame} onCancel={onCancelNewGame} />
      );
    }

    if (phase === 'TRADE_COMPOSE' && trade && trade.fromId === playerId) {
      return <TradeOverlay state={state} trade={trade} onDispatch={onDispatch} />;
    }

    if (phase === 'TRADE_REVIEW' && trade && trade.toId === playerId) {
      return <TradeReviewOverlay state={state} trade={trade} onDispatch={onDispatch} />;
    }

    if (showPropertyManager && isActive) {
      return (
        <PropertyManagerOverlay
          state={state}
          playerId={playerId}
          onDispatch={onDispatch}
          onClose={() => setShowPropertyManager(false)}
        />
      );
    }

    // Delay landing overlays while pawn is hopping step-by-step
    if (isAnimatingMove) return null;

    if (phase === 'DEBT_RESOLUTION' && pendingDebt && pendingDebt.debtorId === playerId) {
      return (
        <DebtOverlay
          state={state}
          debt={pendingDebt}
          onOpenPropertyManager={() => setShowPropertyManager(true)}
          onDispatch={onDispatch}
        />
      );
    }

    if (!isTurnOwner) return null;

    if (phase === 'JAIL_DECISION') {
      return (
        <JailOverlay
          player={player}
          isDiceRolling={isDiceRolling}
          onJailRollRequest={onJailRollRequest}
          onDispatch={onDispatch}
        />
      );
    }

    if (phase === 'AWAIT_BUY_DECISION' && state.activeTileId !== null) {
      return (
        <BuyDecisionOverlay
          tileId={state.activeTileId}
          player={player}
          onDispatch={onDispatch}
        />
      );
    }

    if (phase === 'AWAIT_BUILD_DECISION' && state.activeTileId !== null) {
      return (
        <BuildDecisionOverlay
          state={state}
          tileId={state.activeTileId}
          playerId={playerId}
          onDispatch={onDispatch}
        />
      );
    }

    if (phase === 'CARD_DISPLAY' && state.activeCard) {
      return (
        <CardOverlay
          deck={state.activeCard.deck}
          cardId={state.activeCard.cardId}
          onDispatch={onDispatch}
        />
      );
    }

    if (phase === 'TAX_CHOICE') {
      return <TaxChoiceOverlay state={state} playerId={playerId} onDispatch={onDispatch} />;
    }

    return null;
  };

  // Bottom bar primary right CTA
  const renderPrimaryCta = () => {
    if (phase === 'DEBT_RESOLUTION' && pendingDebt?.debtorId === playerId) {
      return (
        <button
          type="button"
          className="pp-btn pp-btn--danger"
          onClick={() => setShowPropertyManager(false)}
        >
          Trả nợ ({formatCash(pendingDebt.amount)})
        </button>
      );
    }

    if (!isTurnOwner || !isActive) {
      return <span className="pp-wait-hint">{badgeText}</span>;
    }

    if (phase === 'AWAIT_ROLL') {
      const isDoubleRetry = state.consecutiveDoubles > 0;
      return (
        <button
          type="button"
          className={`pp-btn pp-btn--accent ${!isAnimatingMove && !isDiceRolling ? 'pp-btn--pulse' : ''}`}
          disabled={isAnimatingMove || isDiceRolling}
          onClick={onRollDiceRequest}
        >
          {isDoubleRetry
            ? state.consecutiveDoubles >= 2
              ? 'Đổ lại (Đôi 2/3 — Cẩn thận tù!)'
              : 'Đổ lại (Đổ đôi 1/3!)'
            : 'Chạm xúc xắc giữa bàn'}
        </button>
      );
    }

    if (phase === 'AWAIT_UTILITY_CARD_ROLL') {
      return (
        <button
          type="button"
          className={`pp-btn pp-btn--accent ${!isAnimatingMove && !isDiceRolling ? 'pp-btn--pulse' : ''}`}
          disabled={isAnimatingMove || isDiceRolling}
          onClick={onRollUtilityCardRequest}
        >
          Đổ xúc xắc ×10
        </button>
      );
    }

    if (phase === 'AWAIT_END_TURN') {
      return (
        <button
          type="button"
          className="pp-btn pp-btn--primary"
          disabled={isAnimatingMove || isDiceRolling}
          onClick={() => onDispatch({ type: 'END_TURN' })}
        >
          Kết thúc lượt
        </button>
      );
    }

    return null;
  };

  return (
    <div
      className={`player-panel-root ${isActive ? 'player-panel-root--active' : 'player-panel-root--dim'}`}
      style={{ '--player-accent': player.color } as React.CSSProperties}
    >
      {/* Floating cash event popups near cash badge */}
      {floatingCashEvents.length > 0 && (
        <div className="pp-cash-floats" aria-hidden="true">
          {floatingCashEvents.map((ev, idx) => (
            <div
              key={ev.id}
              className={`pp-cash-float-item animate-cash-float ${
                ev.delta >= 0 ? 'pp-cash-float-item--gain' : 'pp-cash-float-item--loss'
              }`}
              style={{ top: idx * 18 }}
            >
              {ev.delta >= 0 ? `+${formatCash(ev.delta)}` : formatCash(ev.delta)}
            </div>
          ))}
        </div>
      )}

      {/* Header strip */}
      <div className="pp-header">
        <div className="pp-header-left">
          <div className="pp-token-badge">
            <TokenSvg tokenId={player.tokenId} color={player.color} size={18} />
          </div>
          <span className="pp-player-name">{player.name}</span>
          <span className={badgeClass}>{badgeText}</span>
        </div>

        <div className="pp-header-right">
          {isTurnOwner && state.consecutiveDoubles > 0 && !shownInJail && (
            state.consecutiveDoubles >= 2 ? (
              <span className="pp-mini-pill pp-mini-pill--doubles-warn">
                ĐÔI 2/3 • CẨN THẬN TÙ!
              </span>
            ) : (
              <span className="pp-mini-pill pp-mini-pill--doubles">
                ĐÔI 1/3
              </span>
            )
          )}
          {shownInJail && (
            <span className="pp-mini-pill pp-mini-pill--jail">
              Ở TÙ {Math.min(player.jailTurns + 1, 3)}/3
            </span>
          )}
          {player.jailCards.length > 0 && (
            <span className="pp-mini-pill pp-mini-pill--card" title="Thẻ Ra Tù Miễn Phí">
              <JailCardIcon size={12} />×{player.jailCards.length}
            </span>
          )}
          <div className={`pp-cash ${shownCash < 100 ? 'pp-cash--low' : ''}`}>
            {formatCash(shownCash)}
          </div>
        </div>
      </div>

      {/* Middle strip: owned property chips + 1-line log */}
      <div className="pp-middle">
        <div ref={propsScrollRef} className="pp-props-scroll" role="list" aria-label="Tài sản đang sở hữu">
          {ownedTileIds.length === 0 ? (
            <div className="pp-props-empty">
              Chưa sở hữu bất động sản — đổ xúc xắc để bắt đầu mua đất
            </div>
          ) : (
            ownedTileIds.map((tileId) => {
              const tile = getTileById(tileId);
              const ownership = state.properties[tileId];
              const isProperty = tile.type === 'property';
              const hasMonopoly =
                isProperty && tile.colorGroup
                  ? hasCompleteColorGroup(state, playerId, tile.colorGroup)
                  : false;

              return (
                <button
                  key={tileId}
                  type="button"
                  role="listitem"
                  className={`pp-prop-chip ${hasMonopoly ? 'pp-prop-chip--monopoly' : ''}`}
                  onClick={() => onInspectTile(tileId)}
                  aria-label={tile.name}
                >
                  <div
                    className="pp-prop-chip-band"
                    style={{ background: getTileBandColor(tile) }}
                  />
                  <div className="pp-prop-chip-name">{getShortTileName(tile.name)}</div>
                  <div className="pp-prop-chip-meta">
                    {isProperty ? (
                      ownership?.houses === 5 ? (
                        <HotelSvg size={13} />
                      ) : (ownership?.houses ?? 0) > 0 ? (
                        Array.from({ length: ownership.houses }).map((_, idx) => (
                          <HouseSvg key={idx} size={11} />
                        ))
                      ) : (
                        <span style={{ fontSize: 9, fontWeight: 700, color: '#646B65' }}>
                          {hasMonopoly ? 'Bộ đủ' : `#${tileId}`}
                        </span>
                      )
                    ) : tile.type === 'station' ? (
                      <StationSvg size={12} />
                    ) : tile.id === 12 ? (
                      <ElectricSvg size={12} />
                    ) : (
                      <WaterSvg size={12} />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="pp-log-line">
          {latestLog ? (
            <>
              <span className="pp-log-turn">Lượt {latestLog.turn}:</span>
              <span className="pp-log-text">{latestLog.text}</span>
            </>
          ) : (
            <span className="pp-log-text">Sẵn sàng bắt đầu ván đấu.</span>
          )}
        </div>
      </div>

      {/* Bottom action bar */}
      <div className="pp-actions">
        <div className="pp-actions-left">
          <button
            type="button"
            className="pp-btn"
            disabled={!canOpenTools}
            onClick={() => setShowPropertyManager(true)}
          >
            <BuildIcon size={15} />
            Bán nhà / Đất
          </button>
          <button
            type="button"
            className="pp-btn"
            disabled={!canOpenTools}
            onClick={() => onDispatch({ type: 'OPEN_TRADE', fromId: playerId })}
          >
            <TradeIcon size={15} />
            Giao dịch
          </button>
        </div>

        <div className="pp-actions-right">{renderPrimaryCta()}</div>
      </div>

      {/* Strictly contained in-panel overlays */}
      {renderOverlay()}
    </div>
  );
}
