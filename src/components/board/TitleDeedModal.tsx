import type {
  BoardTile,
  ColorGroup,
  PlayerId,
  PropertyOwnership,
} from '../../types/game';
import {
  CloseIcon,
  ElectricSvg,
  HotelSvg,
  HouseSvg,
  StationSvg,
  WaterSvg,
} from '../icons/GameIcons';

export interface TitleDeedModalProps {
  tile: BoardTile;
  ownership?: PropertyOwnership;
  ownerName?: string | null;
  ownerColor?: string | null;
  hasMonopoly?: boolean;
  activePlayerId: PlayerId;
  onClose: () => void;
}

const GROUP_LABELS: Record<ColorGroup, string> = {
  brown: 'Nhóm Nâu',
  light_blue: 'Nhóm Xanh Nhạt',
  teal: 'Nhóm Xanh Ngọc',
  magenta: 'Nhóm Hồng Tím',
  orange_red: 'Nhóm Cam Đỏ',
  yellow: 'Nhóm Vàng',
  sky_blue: 'Nhóm Xanh Da Trời',
  dark_blue: 'Nhóm Xanh Đậm',
};

function isLightHex(hex?: string): boolean {
  if (!hex || !/^#([0-9a-fA-F]{6})$/.test(hex)) return true;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

export function TitleDeedModal({
  tile,
  ownership,
  ownerName,
  ownerColor,
  hasMonopoly = false,
  activePlayerId,
  onClose,
}: TitleDeedModalProps) {
  const isProperty = tile.type === 'property';
  const isStation = tile.type === 'station';
  const isUtility = tile.type === 'utility';
  const headerBg = isProperty
    ? (tile.colorHex ?? '#64748B')
    : isStation
      ? '#1C1F1D'
      : isUtility
        ? tile.id === 12
          ? '#FEF08A'
          : '#BAE6FD'
        : '#E8E0CC';
  const headerColor = isLightHex(headerBg) ? '#1C1F1D' : '#FFFDF8';

  const houses = ownership?.houses ?? 0;
  const mortgaged = ownership?.mortgaged ?? false;
  const mortgageValue =
    tile.mortgageValue ?? (tile.price ? tile.price / 2 : undefined);
  const unmortgageCost =
    tile.unmortgageCost ??
    (mortgageValue !== undefined
      ? Math.ceil((mortgageValue * 11) / 10)
      : undefined);

  const rotationClass =
    activePlayerId === 'p1' ? 'title-deed-card--p1' : 'title-deed-card--p2';

  return (
    <div
      className="board-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Thông tin ô ${tile.name}`}
    >
      <div
        className={`title-deed-rotator ${rotationClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="title-deed-paper title-deed-card animate-card-pop">
        <div
          className="title-deed-header"
          style={{ backgroundColor: headerBg, color: headerColor }}
        >
          <div className="title-deed-kicker">
            {isProperty && tile.colorGroup
              ? `CHỦ QUYỀN • ${GROUP_LABELS[tile.colorGroup]}`
              : isStation
                ? 'BẾN XE • NHÀ GA'
                : isUtility
                  ? 'TIỆN ÍCH CÔNG CỘNG'
                  : 'THÔNG TIN Ô'}
          </div>
          <div className="title-deed-name">{tile.name}</div>
        </div>

        {(isStation || isUtility) && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '2px 0' }}>
            {isStation ? (
              <StationSvg size={32} />
            ) : tile.id === 12 ? (
              <ElectricSvg size={32} />
            ) : (
              <WaterSvg size={32} />
            )}
          </div>
        )}

        {/* Ownership & status badges */}
        {(ownerName || mortgaged || hasMonopoly || houses > 0 || tile.price) && (
          <div className="title-deed-status-row">
            {typeof tile.price === 'number' && (
              <span className="title-deed-badge">Giá: ${tile.price}</span>
            )}
            {ownerName ? (
              <span
                className="title-deed-badge"
                style={{
                  borderColor: ownerColor ?? '#1C1F1D',
                  backgroundColor: '#FFFDF8',
                }}
              >
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    backgroundColor: ownerColor ?? '#1C1F1D',
                    display: 'inline-block',
                  }}
                />
                Chủ: {ownerName}
              </span>
            ) : (
              (isProperty || isStation || isUtility) && (
                <span className="title-deed-badge">Chưa có chủ</span>
              )
            )}
            {hasMonopoly && isProperty && (
              <span className="title-deed-badge title-deed-badge--monopoly">
                Đủ bộ màu ×2
              </span>
            )}
            {houses === 5 && (
              <span className="title-deed-badge">
                <HotelSvg size={12} /> Khách sạn
              </span>
            )}
            {houses >= 1 && houses <= 4 && (
              <span className="title-deed-badge">
                <HouseSvg size={11} /> {houses} nhà
              </span>
            )}
            {mortgaged && (
              <span className="title-deed-badge title-deed-badge--mortgaged">
                ĐÃ THẾ CHẤP
              </span>
            )}
          </div>
        )}

        {/* Property rent schedule */}
        {isProperty && tile.rents && (
          <table className="title-deed-rents">
            <tbody>
              <tr className={!mortgaged && !hasMonopoly && houses === 0 ? 'is-current' : ''}>
                <td>Đất trống</td>
                <td>${tile.rents[0]}</td>
              </tr>
              <tr className={!mortgaged && hasMonopoly && houses === 0 ? 'is-current' : ''}>
                <td>Đủ bộ màu (×2)</td>
                <td>${tile.rents[0] * 2}</td>
              </tr>
              <tr className={!mortgaged && houses === 1 ? 'is-current' : ''}>
                <td>Với 1 nhà</td>
                <td>${tile.rents[1]}</td>
              </tr>
              <tr className={!mortgaged && houses === 2 ? 'is-current' : ''}>
                <td>Với 2 nhà</td>
                <td>${tile.rents[2]}</td>
              </tr>
              <tr className={!mortgaged && houses === 3 ? 'is-current' : ''}>
                <td>Với 3 nhà</td>
                <td>${tile.rents[3]}</td>
              </tr>
              <tr className={!mortgaged && houses === 4 ? 'is-current' : ''}>
                <td>Với 4 nhà</td>
                <td>${tile.rents[4]}</td>
              </tr>
              <tr className={!mortgaged && houses === 5 ? 'is-current' : ''}>
                <td>Với Khách sạn</td>
                <td>${tile.rents[5]}</td>
              </tr>
            </tbody>
          </table>
        )}

        {/* Station rent schedule */}
        {isStation && (
          <table className="title-deed-rents">
            <tbody>
              <tr>
                <td>Sở hữu 1 bến</td>
                <td>$25</td>
              </tr>
              <tr>
                <td>Sở hữu 2 bến</td>
                <td>$50</td>
              </tr>
              <tr>
                <td>Sở hữu 3 bến</td>
                <td>$100</td>
              </tr>
              <tr>
                <td>Sở hữu 4 bến</td>
                <td>$200</td>
              </tr>
            </tbody>
          </table>
        )}

        {/* Utility rent schedule */}
        {isUtility && (
          <table className="title-deed-rents">
            <tbody>
              <tr>
                <td>Sở hữu 1 công ty</td>
                <td>4× tổng xúc xắc</td>
              </tr>
              <tr>
                <td>Sở hữu cả 2 công ty</td>
                <td>10× tổng xúc xắc</td>
              </tr>
            </tbody>
          </table>
        )}

        {/* Special non-ownable tiles */}
        {!isProperty && !isStation && !isUtility && (
          <p className="title-deed-note" style={{ fontSize: 12.5, padding: '8px 4px' }}>
            {tile.type === 'go' && 'Đi qua hoặc dừng tại ô Bắt Đầu sẽ nhận $200 từ ngân hàng.'}
            {tile.type === 'jail' && 'Đang bị giam: chờ đổ đôi, trả $50, hoặc dùng thẻ Ra Tù. Dừng bình thường chỉ là thăm tù.'}
            {tile.type === 'free_parking' && 'Ô nghỉ ngơi an toàn, không thu tiền và không có quỹ thưởng.'}
            {tile.type === 'go_to_jail' && 'Chuyển thẳng vào ô Tù, không được nhận $200 khi đi qua Bắt Đầu.'}
            {tile.type === 'tax' && tile.taxType === 'income' && 'Chọn nộp 10% tổng tài sản hoặc $200 tiền mặt cho ngân hàng.'}
            {tile.type === 'tax' && tile.taxType === 'luxury' && 'Nộp $100 thuế xa xỉ cho ngân hàng.'}
            {tile.type === 'chance' && 'Rút 1 lá bài Cơ Hội và thực hiện hiệu ứng ngay lập tức.'}
            {tile.type === 'community' && 'Rút 1 lá bài Khí Vận và thực hiện hiệu ứng ngay lập tức.'}
          </p>
        )}

        {/* Costs footer */}
        {(isProperty || isStation || isUtility) && (
          <div className="title-deed-meta">
            {isProperty && typeof tile.houseCost === 'number' && (
              <>
                <span>Giá xây mỗi nhà / KS</span>
                <strong>${tile.houseCost}</strong>
              </>
            )}
            {typeof mortgageValue === 'number' && (
              <>
                <span>Giá trị thế chấp (50%)</span>
                <strong>${mortgageValue}</strong>
              </>
            )}
            {typeof unmortgageCost === 'number' && (
              <>
                <span>Chuộc lại (110%)</span>
                <strong>${unmortgageCost}</strong>
              </>
            )}
          </div>
        )}

        {isProperty && (
          <p className="title-deed-note">
            Xây dựng đều tay trên các ô cùng màu. Phải bán hết nhà trước khi thế chấp hoặc giao dịch.
          </p>
        )}

        <button
          type="button"
          className="title-deed-close-btn"
          onClick={onClose}
        >
          <CloseIcon size={16} />
          <span>Đóng</span>
        </button>
        </div>
      </div>
    </div>
  );
}
