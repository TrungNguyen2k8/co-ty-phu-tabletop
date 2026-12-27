import {
  ChanceSvg,
  CommunitySvg,
  FullscreenIcon,
  HotelSvg,
  HouseSvg,
  NewGameIcon,
  SoundIcon,
} from '../icons/GameIcons';
import { DiceBox } from './DiceBox';

export interface CenterBoardProps {
  dice: [number, number];
  isRolling: boolean;
  canRoll: boolean;
  dicePrompt?: string;
  onRoll: () => void;
  bankHouses: number;
  bankHotels: number;
  chanceCount: number;
  communityCount: number;
  soundEnabled: boolean;
  isFullscreen: boolean;
  onToggleSound: () => void;
  onToggleFullscreen: () => void;
  onRequestNewGame: () => void;
}

export function CenterBoard({
  dice,
  isRolling,
  canRoll,
  dicePrompt,
  onRoll,
  bankHouses,
  bankHotels,
  chanceCount,
  communityCount,
  soundEnabled,
  isFullscreen,
  onToggleSound,
  onToggleFullscreen,
  onRequestNewGame,
}: CenterBoardProps) {
  return (
    <div className="board-center">
      {/* Top-right utility buttons */}
      <div className="center-utils" role="toolbar" aria-label="Tiện ích bàn cờ">
        <button
          type="button"
          className="center-util-btn"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
          title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
        >
          <FullscreenIcon isFullscreen={isFullscreen} size={18} />
        </button>
        <button
          type="button"
          className="center-util-btn"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
          title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
        >
          <SoundIcon enabled={soundEnabled} size={18} />
        </button>
        <button
          type="button"
          className="center-util-btn"
          onClick={onRequestNewGame}
          aria-label="Ván mới"
          title="Ván mới"
        >
          <NewGameIcon size={18} />
        </button>
      </div>

      {/* Community Chest deck (top-left) */}
      <div className="board-deck board-deck--community" aria-hidden="true">
        <div className="board-deck-inner">
          <span className="board-deck-badge">
            <CommunitySvg size={18} />
          </span>
          <span className="board-deck-title">KHÍ VẬN</span>
          <span className="board-deck-count">{communityCount} lá</span>
        </div>
      </div>

      {/* Chance deck (bottom-right) */}
      <div className="board-deck board-deck--chance" aria-hidden="true">
        <div className="board-deck-inner">
          <span className="board-deck-badge">
            <ChanceSvg size={18} />
          </span>
          <span className="board-deck-title">CƠ HỘI</span>
          <span className="board-deck-count">{chanceCount} lá</span>
        </div>
      </div>

      {/* Center brand mark */}
      <div className="board-brand" aria-hidden="true">
        <div className="board-brand-banner">CỜ TỶ PHÚ</div>
        <div className="board-brand-sub">Tabletop • Việt Nam</div>
      </div>

      {/* Interactive center dice */}
      <DiceBox
        dice={dice}
        isRolling={isRolling}
        canRoll={canRoll}
        prompt={dicePrompt}
        onRoll={onRoll}
      />

      {/* Bottom-left bank inventory pill */}
      <div
        className="center-bank-pill"
        aria-label={`Kho ngân hàng: ${bankHouses} nhà trên 32, ${bankHotels} khách sạn trên 12`}
      >
        <span className="center-bank-dot">
          <HouseSvg size={12} />
          <span>Nhà: {bankHouses}/32</span>
        </span>
        <span aria-hidden="true">•</span>
        <span className="center-bank-dot">
          <HotelSvg size={13} />
          <span>KS: {bankHotels}/12</span>
        </span>
      </div>
    </div>
  );
}
