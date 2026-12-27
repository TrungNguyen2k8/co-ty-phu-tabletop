import { useState } from 'react';
import { getTileById } from '../../data/boardData';
import { canTradeTile, getOwnedTileIds } from '../../engine/selectors';
import type { GameAction, GameState, TradeProposal } from '../../types/game';
import { JailCardIcon, TradeIcon } from '../icons/GameIcons';
import { formatCash, getShortTileName, getTileBandColor, sortOwnedTileIds } from './panelUtils';

export interface TradeOverlayProps {
  state: GameState;
  trade: TradeProposal;
  onDispatch: (action: GameAction) => void;
}

export function TradeOverlay({ state, trade, onDispatch }: TradeOverlayProps) {
  const fromPlayer = state.players[trade.fromId];
  const toPlayer = state.players[trade.toId];

  const [offerCash, setOfferCash] = useState(trade.offerCash);
  const [requestCash, setRequestCash] = useState(trade.requestCash);
  const [offerTileIds, setOfferTileIds] = useState<number[]>(trade.offerTileIds);
  const [requestTileIds, setRequestTileIds] = useState<number[]>(trade.requestTileIds);
  const [offerJailCards, setOfferJailCards] = useState(trade.offerJailCards);
  const [requestJailCards, setRequestJailCards] = useState(trade.requestJailCards);

  const offerableTiles = sortOwnedTileIds(
    getOwnedTileIds(state, trade.fromId).filter((id) => canTradeTile(state, trade.fromId, id).allowed),
  );
  const requestableTiles = sortOwnedTileIds(
    getOwnedTileIds(state, trade.toId).filter((id) => canTradeTile(state, trade.toId, id).allowed),
  );

  const toggleOfferTile = (tileId: number) => {
    setOfferTileIds((prev) =>
      prev.includes(tileId) ? prev.filter((id) => id !== tileId) : [...prev, tileId],
    );
  };

  const toggleRequestTile = (tileId: number) => {
    setRequestTileIds((prev) =>
      prev.includes(tileId) ? prev.filter((id) => id !== tileId) : [...prev, tileId],
    );
  };

  const clampCash = (val: number, max: number) => Math.max(0, Math.min(max, val));

  const offerCount = offerTileIds.length + (offerCash > 0 ? 1 : 0) + (offerJailCards > 0 ? 1 : 0);
  const requestCount =
    requestTileIds.length + (requestCash > 0 ? 1 : 0) + (requestJailCards > 0 ? 1 : 0);
  const canSubmit = offerCount > 0 || requestCount > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onDispatch({
      type: 'SUBMIT_TRADE',
      proposal: {
        fromId: trade.fromId,
        toId: trade.toId,
        offerCash,
        requestCash,
        offerTileIds,
        requestTileIds,
        offerJailCards,
        requestJailCards,
      },
    });
  };

  return (
    <div className="pp-overlay" role="region" aria-label="Đề xuất giao dịch">
      <div className="pp-overlay-head">
        <div className="pp-overlay-title">
          <TradeIcon size={15} />
          <span>Giao dịch với {toPlayer.name}</span>
        </div>
        <span style={{ fontSize: 10.5, fontWeight: 700, color: '#646B65' }}>
          Chọn đất chưa xây, tiền hoặc thẻ ra tù
        </span>
      </div>

      <div className="pp-trade-cols">
        {/* Col 1: You Offer */}
        <div className="pp-trade-col">
          <div className="pp-trade-col-head">
            <span style={{ color: '#B91C1C' }}>BẠN ĐƯA ({offerTileIds.length} đất)</span>
            <span style={{ color: '#646B65', fontSize: 9.5 }}>Có {formatCash(fromPlayer.cash)}</span>
          </div>

          <div className="pp-trade-chips">
            {offerableTiles.length === 0 ? (
              <span style={{ fontSize: 10, color: '#646B65', fontWeight: 600 }}>
                Không có đất chưa xây
              </span>
            ) : (
              offerableTiles.map((tileId) => {
                const tile = getTileById(tileId);
                const selected = offerTileIds.includes(tileId);
                const mortgaged = state.properties[tileId]?.mortgaged;
                return (
                  <button
                    key={tileId}
                    type="button"
                    className={`pp-trade-chip ${selected ? 'pp-trade-chip--selected' : ''}`}
                    onClick={() => toggleOfferTile(tileId)}
                  >
                    <span className="pp-trade-chip-bar" style={{ background: getTileBandColor(tile) }} />
                    <span>
                      {getShortTileName(tile.name)}
                      {mortgaged ? ' (TC)' : ''}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="pp-trade-cash-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <button
                type="button"
                className="pp-trade-step-btn"
                disabled={offerCash <= 0}
                onClick={() => setOfferCash((v) => clampCash(v - 50, fromPlayer.cash))}
              >
                -$50
              </button>
              <span className="pp-trade-cash-val">{formatCash(offerCash)}</span>
              <button
                type="button"
                className="pp-trade-step-btn"
                disabled={offerCash >= fromPlayer.cash}
                onClick={() => setOfferCash((v) => clampCash(v + 50, fromPlayer.cash))}
              >
                +$50
              </button>
              <button
                type="button"
                className="pp-trade-step-btn"
                disabled={offerCash >= fromPlayer.cash}
                onClick={() => setOfferCash((v) => clampCash(v + 100, fromPlayer.cash))}
              >
                +$100
              </button>
              {offerCash > 0 && (
                <button
                  type="button"
                  className="pp-trade-step-btn"
                  onClick={() => setOfferCash(0)}
                >
                  0
                </button>
              )}
            </div>

            {fromPlayer.jailCards.length > 0 && (
              <button
                type="button"
                className={`pp-trade-step-btn ${offerJailCards > 0 ? 'pp-trade-step-btn--active' : ''}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}
                onClick={() =>
                  setOfferJailCards((c) => (c + 1 > fromPlayer.jailCards.length ? 0 : c + 1))
                }
              >
                <JailCardIcon size={12} />
                {offerJailCards}/{fromPlayer.jailCards.length}
              </button>
            )}
          </div>
        </div>

        {/* Col 2: You Request */}
        <div className="pp-trade-col">
          <div className="pp-trade-col-head">
            <span style={{ color: '#15803D' }}>BẠN NHẬN ({requestTileIds.length} đất)</span>
            <span style={{ color: '#646B65', fontSize: 9.5 }}>Có {formatCash(toPlayer.cash)}</span>
          </div>

          <div className="pp-trade-chips">
            {requestableTiles.length === 0 ? (
              <span style={{ fontSize: 10, color: '#646B65', fontWeight: 600 }}>
                Đối thủ không có đất chưa xây
              </span>
            ) : (
              requestableTiles.map((tileId) => {
                const tile = getTileById(tileId);
                const selected = requestTileIds.includes(tileId);
                const mortgaged = state.properties[tileId]?.mortgaged;
                return (
                  <button
                    key={tileId}
                    type="button"
                    className={`pp-trade-chip ${selected ? 'pp-trade-chip--selected' : ''}`}
                    onClick={() => toggleRequestTile(tileId)}
                  >
                    <span className="pp-trade-chip-bar" style={{ background: getTileBandColor(tile) }} />
                    <span>
                      {getShortTileName(tile.name)}
                      {mortgaged ? ' (TC)' : ''}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="pp-trade-cash-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <button
                type="button"
                className="pp-trade-step-btn"
                disabled={requestCash <= 0}
                onClick={() => setRequestCash((v) => clampCash(v - 50, toPlayer.cash))}
              >
                -$50
              </button>
              <span className="pp-trade-cash-val">{formatCash(requestCash)}</span>
              <button
                type="button"
                className="pp-trade-step-btn"
                disabled={requestCash >= toPlayer.cash}
                onClick={() => setRequestCash((v) => clampCash(v + 50, toPlayer.cash))}
              >
                +$50
              </button>
              <button
                type="button"
                className="pp-trade-step-btn"
                disabled={requestCash >= toPlayer.cash}
                onClick={() => setRequestCash((v) => clampCash(v + 100, toPlayer.cash))}
              >
                +$100
              </button>
              {requestCash > 0 && (
                <button
                  type="button"
                  className="pp-trade-step-btn"
                  onClick={() => setRequestCash(0)}
                >
                  0
                </button>
              )}
            </div>

            {toPlayer.jailCards.length > 0 && (
              <button
                type="button"
                className={`pp-trade-step-btn ${requestJailCards > 0 ? 'pp-trade-step-btn--active' : ''}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}
                onClick={() =>
                  setRequestJailCards((c) => (c + 1 > toPlayer.jailCards.length ? 0 : c + 1))
                }
              >
                <JailCardIcon size={12} />
                {requestJailCards}/{toPlayer.jailCards.length}
              </button>
            )}
          </div>
        </div>

        {/* Col 3: Summary & Submit / Cancel */}
        <div className="pp-trade-rail">
          <div className="pp-trade-summary">
            <div style={{ color: '#B91C1C' }}>
              Đưa: {offerTileIds.length} đất, {formatCash(offerCash)}
              {offerJailCards > 0 ? `, ${offerJailCards} thẻ` : ''}
            </div>
            <div style={{ color: '#15803D' }}>
              Nhận: {requestTileIds.length} đất, {formatCash(requestCash)}
              {requestJailCards > 0 ? `, ${requestJailCards} thẻ` : ''}
            </div>
          </div>
          <div className="pp-trade-rail-btns">
            <button
              type="button"
              className="pp-btn pp-btn--primary"
              disabled={!canSubmit}
              onClick={handleSubmit}
            >
              Gửi
            </button>
            <button
              type="button"
              className="pp-btn pp-btn--neutral"
              style={{ padding: '0 10px' }}
              onClick={() => onDispatch({ type: 'CANCEL_TRADE' })}
            >
              Hủy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
