import { getTileById } from '../../data/boardData';
import type { GameAction, GameState, TradeProposal } from '../../types/game';
import { JailCardIcon, TradeIcon } from '../icons/GameIcons';
import { formatCash, getShortTileName, getTileBandColor } from './panelUtils';

export interface TradeReviewOverlayProps {
  state: GameState;
  trade: TradeProposal;
  onDispatch: (action: GameAction) => void;
}

export function TradeReviewOverlay({ state, trade, onDispatch }: TradeReviewOverlayProps) {
  const proposer = state.players[trade.fromId];
  // From trade.toId's perspective:
  // They RECEIVE what proposer OFFERS, and they GIVE what proposer REQUESTS.
  const receiveEmpty =
    trade.offerCash === 0 && trade.offerTileIds.length === 0 && trade.offerJailCards === 0;
  const giveEmpty =
    trade.requestCash === 0 && trade.requestTileIds.length === 0 && trade.requestJailCards === 0;

  return (
    <div className="pp-overlay animate-card-pop" role="region" aria-label="Duyệt đề xuất giao dịch">
      <div className="pp-overlay-head">
        <div className="pp-overlay-title">
          <TradeIcon size={15} />
          <span>{proposer.name} gửi đề xuất giao dịch</span>
        </div>
        <span className="pp-status-badge pp-status-badge--urgent">DUYỆT GIAO DỊCH</span>
      </div>

      <div className="pp-overlay-body" style={{ alignItems: 'center' }}>
        <div className="pp-review-grid">
          <div className="pp-review-box pp-review-box--gain">
            <div className="pp-review-label" style={{ color: '#15803D' }}>
              BẠN NHẬN
            </div>
            <div className="pp-review-items">
              {receiveEmpty && <span style={{ color: '#646B65' }}>Không có gì</span>}
              {trade.offerCash > 0 && (
                <span className="pp-review-tag" style={{ color: '#15803D' }}>
                  +{formatCash(trade.offerCash)}
                </span>
              )}
              {trade.offerJailCards > 0 && (
                <span className="pp-review-tag">
                  <JailCardIcon size={12} />
                  {trade.offerJailCards} thẻ ra tù
                </span>
              )}
              {trade.offerTileIds.map((tileId) => {
                const tile = getTileById(tileId);
                const mortgaged = state.properties[tileId]?.mortgaged;
                return (
                  <span key={tileId} className="pp-review-tag">
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 2,
                        background: getTileBandColor(tile),
                        border: '1px solid #1C1F1D',
                      }}
                    />
                    {getShortTileName(tile.name)}
                    {mortgaged ? ' (TC)' : ''}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="pp-review-box pp-review-box--give">
            <div className="pp-review-label" style={{ color: '#B91C1C' }}>
              BẠN ĐƯA
            </div>
            <div className="pp-review-items">
              {giveEmpty && <span style={{ color: '#646B65' }}>Không có gì</span>}
              {trade.requestCash > 0 && (
                <span className="pp-review-tag" style={{ color: '#B91C1C' }}>
                  -{formatCash(trade.requestCash)}
                </span>
              )}
              {trade.requestJailCards > 0 && (
                <span className="pp-review-tag">
                  <JailCardIcon size={12} />
                  {trade.requestJailCards} thẻ ra tù
                </span>
              )}
              {trade.requestTileIds.map((tileId) => {
                const tile = getTileById(tileId);
                const mortgaged = state.properties[tileId]?.mortgaged;
                return (
                  <span key={tileId} className="pp-review-tag">
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 2,
                        background: getTileBandColor(tile),
                        border: '1px solid #1C1F1D',
                      }}
                    />
                    {getShortTileName(tile.name)}
                    {mortgaged ? ' (TC)' : ''}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            className="pp-btn pp-btn--primary"
            style={{ minWidth: 108 }}
            onClick={() => onDispatch({ type: 'RESPOND_TRADE', accept: true })}
          >
            Chấp nhận
          </button>
          <button
            type="button"
            className="pp-btn pp-btn--danger"
            style={{ minWidth: 108 }}
            onClick={() => onDispatch({ type: 'RESPOND_TRADE', accept: false })}
          >
            Từ chối
          </button>
        </div>
      </div>
    </div>
  );
}
