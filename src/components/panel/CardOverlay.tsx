import { getCardById } from '../../data/cardsData';
import type { CardDeck, GameAction } from '../../types/game';
import { ChanceSvg, CommunitySvg } from '../icons/GameIcons';

export interface CardOverlayProps {
  deck: CardDeck;
  cardId: number;
  onDispatch: (action: GameAction) => void;
}

export function CardOverlay({ deck, cardId, onDispatch }: CardOverlayProps) {
  const card = getCardById(deck, cardId);
  const isChance = deck === 'chance';

  return (
    <div className="pp-overlay animate-card-pop" role="region" aria-label={isChance ? 'Thẻ Cơ Hội' : 'Thẻ Khí Vận'}>
      <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', overflow: 'hidden' }}>
        <div className={`pp-card-emblem ${isChance ? 'pp-card-emblem--chance' : 'pp-card-emblem--community'}`}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: '#FFFDF8',
              border: '2px solid #1C1F1D',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isChance ? <ChanceSvg size={28} /> : <CommunitySvg size={28} />}
          </div>
          <span className="pp-card-emblem-label">
            {isChance ? 'CƠ HỘI' : 'KHÍ VẬN'}
          </span>
        </div>

        <div className="pp-card-body">
          <div className="pp-card-title" style={{ color: isChance ? '#C2410C' : '#156D3B' }}>
            {card.title}
          </div>
          <div className="pp-card-text">{card.text}</div>
        </div>

        <div style={{ padding: '0 14px', flexShrink: 0 }}>
          <button
            type="button"
            className="pp-btn pp-btn--primary pp-btn--lg"
            style={{
              background: isChance ? '#E85D26' : '#1E8E4E',
              minWidth: 112,
            }}
            onClick={() => onDispatch({ type: 'APPLY_ACTIVE_CARD' })}
          >
            Tiếp tục
          </button>
        </div>
      </div>
    </div>
  );
}
