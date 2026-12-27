import type { BoardTile as BoardTileData, PropertyOwnership } from '../../types/game';
import {
  ChanceSvg,
  CommunitySvg,
  ElectricSvg,
  GoArrowSvg,
  GoToJailSvg,
  HotelSvg,
  HouseSvg,
  JailBarsSvg,
  ParkingSvg,
  StationSvg,
  TaxSvg,
  WaterSvg,
} from '../icons/GameIcons';
import { getTileGridPosition } from './boardLayout';

export interface BoardTileProps {
  tile: BoardTileData;
  ownership?: PropertyOwnership;
  ownerColor?: string | null;
  isActiveTile?: boolean;
  onSelectTile: (tileId: number) => void;
}

function renderNonPropertyIcon(tile: BoardTileData) {
  switch (tile.type) {
    case 'station':
      return <StationSvg size={22} />;
    case 'utility':
      return tile.id === 12 ? <ElectricSvg size={22} /> : <WaterSvg size={22} />;
    case 'tax':
      return <TaxSvg size={20} />;
    case 'chance':
      return <ChanceSvg size={22} />;
    case 'community':
      return <CommunitySvg size={22} />;
    default:
      return null;
  }
}

export function BoardTile({
  tile,
  ownership,
  ownerColor,
  isActiveTile = false,
  onSelectTile,
}: BoardTileProps) {
  const pos = getTileGridPosition(tile.id);
  const edgeClasses = [
    pos.isRightEdge ? 'board-tile--edge-right' : '',
    pos.isBottomEdge ? 'board-tile--edge-bottom' : '',
    isActiveTile ? 'board-tile--active' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const gridStyle = {
    gridColumn: pos.col,
    gridRow: pos.row,
  };

  // Corners (0, 10, 20, 30)
  if (pos.side === 'corner') {
    return (
      <button
        type="button"
        style={gridStyle}
        className={`board-tile board-tile--corner ${edgeClasses}`}
        onClick={() => onSelectTile(tile.id)}
        aria-label={tile.name}
      >
        {tile.id === 0 && (
          <div className="corner-inner corner-inner--go">
            <span className="corner-sub">NHẬN $200</span>
            <span className="corner-label">BẮT ĐẦU</span>
            <span className="corner-icon">
              <GoArrowSvg size={32} />
            </span>
          </div>
        )}

        {tile.id === 10 && (
          <div className="corner-jail">
            <div className="corner-jail-cell">
              <div className="corner-jail-cell-inner">
                <span className="corner-icon">
                  <JailBarsSvg size={24} />
                </span>
                <span className="corner-jail-text">Ở TÙ</span>
              </div>
            </div>
            <span className="corner-jail-visit-left">CHỈ</span>
            <span className="corner-jail-visit-bottom">THĂM</span>
          </div>
        )}

        {tile.id === 20 && (
          <div className="corner-inner corner-inner--parking">
            <span className="corner-label">ĐỖ XE</span>
            <span className="corner-icon">
              <ParkingSvg size={30} />
            </span>
            <span className="corner-label">MIỄN PHÍ</span>
          </div>
        )}

        {tile.id === 30 && (
          <div className="corner-inner corner-inner--gotojail">
            <span className="corner-label">VÀO</span>
            <span className="corner-icon">
              <GoToJailSvg size={30} />
            </span>
            <span className="corner-label">TÙ</span>
          </div>
        )}
      </button>
    );
  }

  const isProperty = tile.type === 'property';
  const houses = ownership?.houses ?? 0;
  const isMortgaged = ownership?.mortgaged ?? false;
  const showPrice = typeof tile.price === 'number' && tile.price > 0;
  const tightName = tile.name.length > 13;

  return (
    <button
      type="button"
      style={gridStyle}
      className={`board-tile board-tile--${pos.side} ${edgeClasses}`}
      onClick={() => onSelectTile(tile.id)}
      aria-label={`${tile.name}${showPrice ? `, giá $${tile.price}` : ''}${isMortgaged ? ', đã thế chấp' : ''}`}
    >
      <div className="tile-inner">
        {isProperty && (
          <div
            className="tile-color-bar"
            style={{ backgroundColor: tile.colorHex ?? '#94A3B8' }}
          >
            {houses === 5 && (
              <div className="tile-buildings" aria-label="Khách sạn">
                <HotelSvg size={13} />
              </div>
            )}
            {houses >= 1 && houses <= 4 && (
              <div className="tile-buildings" aria-label={`${houses} nhà`}>
                {Array.from({ length: houses }).map((_, idx) => (
                  <HouseSvg key={idx} size={10} />
                ))}
              </div>
            )}
          </div>
        )}

        <div className={`tile-body ${isProperty ? '' : 'tile-body--no-bar'}`}>
          <span className={`tile-name ${tightName ? 'tile-name--tight' : ''}`}>
            {tile.name}
          </span>

          {!isProperty && (
            <div className="tile-icon-wrap">{renderNonPropertyIcon(tile)}</div>
          )}

          {tile.type === 'tax' && (
            <span className="tile-price">
              {tile.taxType === 'income' ? '$200 / 10%' : '$100'}
            </span>
          )}

          {showPrice && <span className="tile-price">${tile.price}</span>}
        </div>

        {ownerColor && (
          <div
            className="tile-owner-bar"
            style={{ backgroundColor: ownerColor }}
            aria-hidden="true"
          />
        )}

        {isMortgaged && (
          <div className="tile-mortgage-stamp" aria-hidden="true">
            <span>THẾ CHẤP</span>
          </div>
        )}
      </div>
    </button>
  );
}
