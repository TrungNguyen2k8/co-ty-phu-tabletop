import type { GameAction, PlayerState } from '../../types/game';
import { JailBarsSvg, JailCardIcon } from '../icons/GameIcons';
import { formatCash } from './panelUtils';

export interface JailOverlayProps {
  player: PlayerState;
  isDiceRolling: boolean;
  onJailRollRequest: () => void;
  onDispatch: (action: GameAction) => void;
}

export function JailOverlay({
  player,
  isDiceRolling,
  onJailRollRequest,
  onDispatch,
}: JailOverlayProps) {
  const canPayFine = player.cash >= 50;
  const hasJailCard = player.jailCards.length > 0;
  const jailTurnLabel = Math.min(player.jailTurns + 1, 3);

  return (
    <div className="pp-overlay animate-card-pop" role="region" aria-label="Quyết định khi đang ở tù">
      <div className="pp-overlay-row">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
          <div className="pp-emblem-box pp-emblem-box--jail">
            <JailBarsSvg size={28} />
          </div>
          <div className="pp-prompt-text">
            <div className="pp-prompt-title" style={{ color: '#C2410C' }}>
              ĐANG Ở TÙ — Lượt {jailTurnLabel}/3
            </div>
            <div className="pp-prompt-sub">
              {jailTurnLabel === 3
                ? 'Lượt cuối: nếu không đổ được đôi, bạn phải trả $50 để ra tù.'
                : 'Chọn trả $50, dùng thẻ miễn phạt, hoặc thử đổ đôi để ra tù.'}
            </div>
          </div>
        </div>

        <div className="pp-cta-stack">
          <div className="pp-cta-group">
            <button
              type="button"
              className="pp-btn pp-btn--danger pp-btn--lg"
              disabled={!canPayFine || isDiceRolling}
              onClick={() => onDispatch({ type: 'JAIL_PAY_FINE' })}
            >
              Trả $50
            </button>
            {hasJailCard && (
              <button
                type="button"
                className="pp-btn pp-btn--amber pp-btn--lg"
                disabled={isDiceRolling}
                onClick={() => onDispatch({ type: 'JAIL_USE_CARD' })}
              >
                <JailCardIcon size={16} />
                Dùng thẻ ({player.jailCards.length})
              </button>
            )}
            <button
              type="button"
              className="pp-btn pp-btn--primary pp-btn--lg"
              disabled={isDiceRolling}
              onClick={onJailRollRequest}
            >
              Đổ đôi
            </button>
          </div>
          {!canPayFine && (
            <span className="pp-hint-warn">
              Cần {formatCash(50)} để đóng phạt (hiện có {formatCash(player.cash)})
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
