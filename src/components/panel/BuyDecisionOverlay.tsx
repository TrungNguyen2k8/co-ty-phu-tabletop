import { getTileById } from '../../data/boardData';
import type { GameAction, PlayerState } from '../../types/game';
import { ElectricSvg, StationSvg, WaterSvg } from '../icons/GameIcons';
import { formatCash, getTileBandColor, getTileCategoryLabel, getTileRentSummary } from './panelUtils';

export interface BuyDecisionOverlayProps {
  tileId: number;
  player: PlayerState;
  onDispatch: (action: GameAction) => void;
}

export function BuyDecisionOverlay({ tileId, player, onDispatch }: BuyDecisionOverlayProps) {
  const tile = getTileById(tileId);
  const price = tile.price ?? 0;
  const canAfford = player.cash >= price;
  const bandColor = getTileBandColor(tile);

  return (
    <div className="pp-overlay animate-card-pop" role="region" aria-label="Mua bất động sản hoặc bỏ qua">
      <div className="pp-overlay-row">
        <div className="pp-mini-deed">
          <div className="pp-mini-deed-stripe" style={{ background: bandColor }} />
          <div className="pp-mini-deed-content">
            <div className="pp-mini-deed-kicker">
              {getTileCategoryLabel(tile)} • Ô {tile.id}
            </div>
            <div className="pp-mini-deed-name" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {tile.type === 'station' && <StationSvg size={18} />}
              {tile.type === 'utility' && (tile.id === 12 ? <ElectricSvg size={18} /> : <WaterSvg size={18} />)}
              <span>{tile.name}</span>
            </div>
            <div className="pp-mini-deed-meta">
              <span>Giá: <strong>{formatCash(price)}</strong></span>
              <span>•</span>
              <span>{getTileRentSummary(tile)}</span>
            </div>
          </div>
        </div>

        <div className="pp-cta-stack">
          <div className="pp-cta-group">
            <button
              type="button"
              className="pp-btn pp-btn--primary pp-btn--lg"
              disabled={!canAfford}
              onClick={() => onDispatch({ type: 'BUY_PROPERTY' })}
            >
              Mua ({formatCash(price)})
            </button>
            <button
              type="button"
              className="pp-btn pp-btn--lg"
              onClick={() => onDispatch({ type: 'SKIP_BUY' })}
            >
              Bỏ qua
            </button>
          </div>
          {!canAfford ? (
            <span className="pp-hint-warn">
              Không đủ tiền (thiếu {formatCash(price - player.cash)}) — chọn Bỏ qua để tiếp tục
            </span>
          ) : (
            <span className="pp-hint-ok">
              Còn lại sau khi mua: {formatCash(player.cash - price)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
