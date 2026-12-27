import { getTileById } from '../../data/boardData';
import {
  canBuildOnTile,
  canMortgageTile,
  canSellOnTile,
  canUnmortgageTile,
  getOwnedTileIds,
  hasCompleteColorGroup,
} from '../../engine/selectors';
import type { GameAction, GameState, PlayerId } from '../../types/game';
import {
  BuildIcon,
  CloseIcon,
  ElectricSvg,
  HotelSvg,
  HouseSvg,
  StationSvg,
  WaterSvg,
} from '../icons/GameIcons';
import {
  formatCash,
  getShortTileName,
  getTileBandColor,
  isLightColor,
  sortOwnedTileIds,
} from './panelUtils';

export interface PropertyManagerOverlayProps {
  state: GameState;
  playerId: PlayerId;
  onDispatch: (action: GameAction) => void;
  onClose: () => void;
}

export function PropertyManagerOverlay({
  state,
  playerId,
  onDispatch,
  onClose,
}: PropertyManagerOverlayProps) {
  const player = state.players[playerId];
  const ownedIds = sortOwnedTileIds(getOwnedTileIds(state, playerId));
  const debtForPlayer =
    state.phase === 'DEBT_RESOLUTION' && state.pendingDebt?.debtorId === playerId
      ? state.pendingDebt
      : null;
  const shortfall = debtForPlayer ? Math.max(0, debtForPlayer.amount - player.cash) : 0;

  return (
    <div className="pp-overlay" role="region" aria-label="Quản lý nhà và thế chấp">
      <div className="pp-overlay-head">
        <div className="pp-overlay-title">
          <BuildIcon size={15} />
          <span>Quản lý Nhà / Thế chấp</span>
          <span className="pp-pm-stock">
            <span className="pp-pm-stock-item">
              <HouseSvg size={12} />
              <span>Nhà: {state.bankHouses}</span>
            </span>
            <span style={{ color: '#9C9178' }}>•</span>
            <span className="pp-pm-stock-item">
              <HotelSvg size={13} />
              <span>KS: {state.bankHotels}</span>
            </span>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {debtForPlayer && (
            <span className="pp-pm-debt-banner">
              {shortfall > 0
                ? `Nợ ${formatCash(debtForPlayer.amount)} • Thiếu ${formatCash(shortfall)}`
                : `Đủ tiền trả nợ (${formatCash(debtForPlayer.amount)})`}
            </span>
          )}
          <button
            type="button"
            className="pp-btn pp-btn--sm pp-btn--neutral"
            onClick={onClose}
          >
            <CloseIcon size={13} />
            Đóng
          </button>
        </div>
      </div>

      <div className="pp-overlay-body">
        {ownedIds.length === 0 ? (
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 13,
              fontWeight: 700,
              color: '#646B65',
              border: '1.5px dashed #CFC4A8',
              borderRadius: 7,
              background: '#FAF7F0',
            }}
          >
            Bạn chưa sở hữu bất động sản nào.
          </div>
        ) : (
          <div className="pp-pm-scroll">
            {ownedIds.map((tileId) => {
              const tile = getTileById(tileId);
              const ownership = state.properties[tileId];
              const isProperty = tile.type === 'property';
              const bandColor = getTileBandColor(tile);
              const headerInk = isLightColor(bandColor) ? '#1C1F1D' : '#FFFDF8';
              const hasMonopoly =
                isProperty && tile.colorGroup
                  ? hasCompleteColorGroup(state, playerId, tile.colorGroup)
                  : false;

              const buildCheck = canBuildOnTile(state, playerId, tileId);
              const sellCheck = canSellOnTile(state, playerId, tileId);
              const mortgageCheck = canMortgageTile(state, playerId, tileId);
              const unmortgageCheck = canUnmortgageTile(state, playerId, tileId);

              const houseCost = tile.houseCost ?? 0;
              const sellRefund = sellCheck.refund ?? Math.floor(houseCost / 2);
              const mortgageVal = mortgageCheck.value ?? tile.mortgageValue ?? 0;
              const unmortgageCost = unmortgageCheck.cost ?? tile.unmortgageCost ?? 0;

              return (
                <div
                  key={tileId}
                  className={`pp-pm-card ${ownership?.mortgaged ? 'pp-pm-card--mortgaged' : ''}`}
                >
                  <div
                    className="pp-pm-card-head"
                    style={{ background: bandColor, color: headerInk }}
                  >
                    <span className="pp-pm-card-name" title={tile.name}>
                      {getShortTileName(tile.name)}
                    </span>
                    <span style={{ fontSize: 9, opacity: 0.9, flexShrink: 0 }}>#{tile.id}</span>
                  </div>

                  <div className="pp-pm-card-status">
                    {ownership?.mortgaged ? (
                      <span className="pp-tc-tag">THẾ CHẤP</span>
                    ) : isProperty ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                        {ownership.houses === 5 ? (
                          <>
                            <HotelSvg size={14} />
                            <span style={{ color: '#C8282B', fontSize: 9.5 }}>KS</span>
                          </>
                        ) : ownership.houses > 0 ? (
                          Array.from({ length: ownership.houses }).map((_, idx) => (
                            <HouseSvg key={idx} size={12} />
                          ))
                        ) : (
                          <span>{hasMonopoly ? 'Đủ bộ' : 'Đất trống'}</span>
                        )}
                      </span>
                    ) : (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        {tile.type === 'station' ? (
                          <StationSvg size={13} />
                        ) : tile.id === 12 ? (
                          <ElectricSvg size={13} />
                        ) : (
                          <WaterSvg size={13} />
                        )}
                        <span>{tile.type === 'station' ? 'Bến xe' : 'Tiện ích'}</span>
                      </span>
                    )}
                    <span style={{ fontSize: 9.5, color: '#646B65' }}>
                      {formatCash(tile.price ?? 0)}
                    </span>
                  </div>

                  {ownership?.mortgaged ? (
                    <div className="pp-pm-card-btns pp-pm-card-btns--single">
                      <button
                        type="button"
                        className="pp-pm-btn pp-pm-btn--unmortgage"
                        disabled={!unmortgageCheck.allowed}
                        title={unmortgageCheck.reason}
                        onClick={() =>
                          onDispatch({ type: 'UNMORTGAGE_PROPERTY', playerId, tileId })
                        }
                      >
                        Chuộc (-{formatCash(unmortgageCost)})
                      </button>
                    </div>
                  ) : isProperty ? (
                    <div className="pp-pm-card-btns">
                      <button
                        type="button"
                        className="pp-pm-btn pp-pm-btn--build"
                        disabled={!buildCheck.allowed}
                        title={buildCheck.reason}
                        onClick={() =>
                          onDispatch({ type: 'BUILD_HOUSE', playerId, tileId })
                        }
                      >
                        +Nhà {formatCash(houseCost)}
                      </button>
                      <button
                        type="button"
                        className="pp-pm-btn pp-pm-btn--sell"
                        disabled={!sellCheck.allowed}
                        title={sellCheck.reason}
                        onClick={() =>
                          onDispatch({ type: 'SELL_HOUSE', playerId, tileId })
                        }
                      >
                        -Nhà {formatCash(sellRefund)}
                      </button>
                      <button
                        type="button"
                        className="pp-pm-btn pp-pm-btn--mortgage"
                        style={{ gridColumn: '1 / -1' }}
                        disabled={!mortgageCheck.allowed}
                        title={mortgageCheck.reason}
                        onClick={() =>
                          onDispatch({ type: 'MORTGAGE_PROPERTY', playerId, tileId })
                        }
                      >
                        Thế chấp (+{formatCash(mortgageVal)})
                      </button>
                    </div>
                  ) : (
                    <div className="pp-pm-card-btns pp-pm-card-btns--single">
                      <button
                        type="button"
                        className="pp-pm-btn pp-pm-btn--mortgage"
                        disabled={!mortgageCheck.allowed}
                        title={mortgageCheck.reason}
                        onClick={() =>
                          onDispatch({ type: 'MORTGAGE_PROPERTY', playerId, tileId })
                        }
                      >
                        Thế chấp (+{formatCash(mortgageVal)})
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
