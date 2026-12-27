import { getTileById } from '../../data/boardData';
import { canBuildOnCurrentTile, hasCompleteColorGroup } from '../../engine/selectors';
import type { GameAction, GameState, PlayerId } from '../../types/game';
import { formatCash, getTileBandColor } from './panelUtils';

export interface BuildDecisionOverlayProps {
  state: GameState;
  tileId: number;
  playerId: PlayerId;
  onDispatch: (action: GameAction) => void;
}

function formatBuildingLevel(level: number): string {
  if (level <= 0) return 'Đất trống';
  if (level >= 5) return 'Khách sạn';
  return `${level} Nhà`;
}

export function BuildDecisionOverlay({
  state,
  tileId,
  playerId,
  onDispatch,
}: BuildDecisionOverlayProps) {
  const tile = getTileById(tileId);
  const player = state.players[playerId];
  const ownership = state.properties[tileId];
  const houses = ownership?.houses ?? 0;

  const buildCheck = canBuildOnCurrentTile(state, playerId, tileId);
  const nextHouses = buildCheck.nextHouses ?? (Math.min(5, houses + 1) as 1 | 2 | 3 | 4 | 5);
  const cost = buildCheck.cost ?? tile.houseCost ?? 0;
  const hasMonopoly = tile.colorGroup
    ? hasCompleteColorGroup(state, playerId, tile.colorGroup)
    : false;

  const currentRent = tile.rents
    ? houses === 0
      ? hasMonopoly
        ? tile.rents[0] * 2
        : tile.rents[0]
      : tile.rents[houses]
    : 0;
  const nextRent = tile.rents ? tile.rents[nextHouses] : 0;

  const bandColor = getTileBandColor(tile);
  const isHotelUpgrade = houses === 4;
  const upgradeLabel = `${formatBuildingLevel(houses)} → ${formatBuildingLevel(nextHouses)}`;

  return (
    <div className="pp-overlay animate-card-pop" role="region" aria-label="Xây nhà hoặc bỏ qua">
      <div className="pp-overlay-row">
        <div className="pp-mini-deed">
          <div className="pp-mini-deed-stripe" style={{ background: bandColor }} />
          <div className="pp-mini-deed-content">
            <div className="pp-mini-deed-kicker">
              ĐẤT CỦA BẠN • Ô {tile.id}
            </div>
            <div className="pp-mini-deed-name">{tile.name}</div>
            <div className="pp-mini-deed-meta">
              <span>{upgradeLabel}</span>
              <span>•</span>
              <span>
                Tiền thuê: <strong>{formatCash(currentRent)}</strong> →{' '}
                <strong>{formatCash(nextRent)}</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="pp-cta-stack">
          <div className="pp-cta-group">
            <button
              type="button"
              className="pp-btn pp-btn--primary pp-btn--lg"
              disabled={!buildCheck.allowed}
              title={buildCheck.reason}
              onClick={() => onDispatch({ type: 'BUILD_CURRENT_TILE' })}
            >
              {isHotelUpgrade
                ? `Nâng Khách sạn (${formatCash(cost)})`
                : `Xây 1 nhà (${formatCash(cost)})`}
            </button>
            <button
              type="button"
              className="pp-btn pp-btn--lg"
              onClick={() => onDispatch({ type: 'SKIP_BUILD' })}
            >
              Bỏ qua
            </button>
          </div>
          {!buildCheck.allowed ? (
            <span className="pp-hint-warn">
              {buildCheck.reason ?? 'Không thể xây thêm tại ô này'}
            </span>
          ) : (
            <span className="pp-hint-ok">
              Còn lại sau khi xây: {formatCash(player.cash - cost)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
