import { useEffect, useState } from 'react';
import { getTileById } from '../../data/boardData';
import {
  canSellHouseOnTile,
  canSellProperty,
  getOwnedTileIds,
  hasCompleteColorGroup,
} from '../../engine/selectors';
import { useRotatedDragScroll } from '../../hooks/useRotatedDragScroll';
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
  const [confirmSellTileId, setConfirmSellTileId] = useState<number | null>(null);
  const scrollRef = useRotatedDragScroll<HTMLDivElement>(playerId);

  useEffect(() => {
    if (confirmSellTileId === null) return;
    const timer = window.setTimeout(() => setConfirmSellTileId(null), 3500);
    return () => window.clearTimeout(timer);
  }, [confirmSellTileId]);

  const player = state.players[playerId];
  const ownedIds = sortOwnedTileIds(getOwnedTileIds(state, playerId));
  const debtForPlayer =
    state.phase === 'DEBT_RESOLUTION' && state.pendingDebt?.debtorId === playerId
      ? state.pendingDebt
      : null;
  const shortfall = debtForPlayer ? Math.max(0, debtForPlayer.amount - player.cash) : 0;

  const handleSellPropertyTap = (tileId: number, allowed: boolean) => {
    if (!allowed) return;
    if (confirmSellTileId !== tileId) {
      setConfirmSellTileId(tileId);
      return;
    }
    setConfirmSellTileId(null);
    onDispatch({ type: 'SELL_PROPERTY', playerId, tileId });
  };

  return (
    <div className="pp-overlay" role="region" aria-label="Bán nhà và đất">
      <div className="pp-overlay-head">
        <div className="pp-overlay-title">
          <BuildIcon size={15} />
          <span>Bán nhà / Đất</span>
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
          <div ref={scrollRef} className="pp-pm-scroll">
            {ownedIds.map((tileId) => {
              const tile = getTileById(tileId);
              const ownership = state.properties[tileId];
              const houses = ownership?.houses ?? 0;
              const isProperty = tile.type === 'property';
              const bandColor = getTileBandColor(tile);
              const headerInk = isLightColor(bandColor) ? '#1C1F1D' : '#FFFDF8';
              const hasMonopoly =
                isProperty && tile.colorGroup
                  ? hasCompleteColorGroup(state, playerId, tile.colorGroup)
                  : false;

              const sellHouseCheck = canSellHouseOnTile(state, playerId, tileId);
              const sellPropCheck = canSellProperty(state, playerId, tileId);

              const houseCost = tile.houseCost ?? 0;
              const houseRefund = sellHouseCheck.refund ?? Math.floor(houseCost / 2);
              const fallbackLandValue = tile.sellValue ?? Math.floor((tile.price ?? 0) / 2);
              const totalSellValue =
                sellPropCheck.totalValue ??
                fallbackLandValue + Math.floor((houses * houseCost) / 2);
              const isConfirming = confirmSellTileId === tileId;

              return (
                <div key={tileId} className="pp-pm-card">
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
                    {isProperty ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                        {houses === 5 ? (
                          <>
                            <HotelSvg size={14} />
                            <span style={{ color: '#C8282B', fontSize: 9.5 }}>KS</span>
                          </>
                        ) : houses > 0 ? (
                          Array.from({ length: houses }).map((_, idx) => (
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

                  {isProperty && houses > 0 ? (
                    <div className="pp-pm-card-btns">
                      <button
                        type="button"
                        className="pp-pm-btn pp-pm-btn--sell"
                        disabled={!sellHouseCheck.allowed}
                        title={sellHouseCheck.reason}
                        onClick={() =>
                          onDispatch({ type: 'SELL_HOUSE', playerId, tileId })
                        }
                      >
                        {houses === 5
                          ? `-KS (+${formatCash(houseRefund)})`
                          : `-1 Nhà (+${formatCash(houseRefund)})`}
                      </button>
                      <button
                        type="button"
                        className={`pp-pm-btn ${isConfirming ? 'pp-pm-btn--confirm' : 'pp-pm-btn--sell-land'}`}
                        disabled={!sellPropCheck.allowed}
                        title={sellPropCheck.reason}
                        onClick={() => handleSellPropertyTap(tileId, sellPropCheck.allowed)}
                      >
                        {isConfirming
                          ? 'Xác nhận?'
                          : `Bán đất (+${formatCash(totalSellValue)})`}
                      </button>
                    </div>
                  ) : (
                    <div className="pp-pm-card-btns pp-pm-card-btns--single">
                      <button
                        type="button"
                        className={`pp-pm-btn ${isConfirming ? 'pp-pm-btn--confirm' : 'pp-pm-btn--sell-land'}`}
                        disabled={!sellPropCheck.allowed}
                        title={sellPropCheck.reason}
                        onClick={() => handleSellPropertyTap(tileId, sellPropCheck.allowed)}
                      >
                        {isConfirming
                          ? 'Xác nhận?'
                          : isProperty
                            ? `Bán đất (+${formatCash(totalSellValue)})`
                            : `Bán (+${formatCash(totalSellValue)})`}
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
