import { computeIncomeTax10Percent } from '../../engine/selectors';
import type { GameAction, GameState, PlayerId } from '../../types/game';
import { TaxSvg } from '../icons/GameIcons';
import { formatCash } from './panelUtils';

export interface TaxChoiceOverlayProps {
  state: GameState;
  playerId: PlayerId;
  onDispatch: (action: GameAction) => void;
}

export function TaxChoiceOverlay({ state, playerId, onDispatch }: TaxChoiceOverlayProps) {
  const tenPercent = computeIncomeTax10Percent(state, playerId);

  return (
    <div className="pp-overlay animate-card-pop" role="region" aria-label="Chọn cách đóng thuế thu nhập">
      <div className="pp-overlay-row">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
          <div className="pp-emblem-box">
            <TaxSvg size={28} />
          </div>
          <div className="pp-prompt-text">
            <div className="pp-prompt-title">Thuế Thu Nhập (Ô 4)</div>
            <div className="pp-prompt-sub">
              Chọn đóng 10% tổng tài sản ({formatCash(tenPercent)}) hoặc nộp mức cố định $200.
            </div>
          </div>
        </div>

        <div className="pp-cta-group">
          <button
            type="button"
            className="pp-btn pp-btn--lg"
            style={{
              background: tenPercent <= 200 ? '#DCFCE7' : '#FFFDF8',
              borderColor: tenPercent <= 200 ? '#15803D' : '#1C1F1D',
            }}
            onClick={() => onDispatch({ type: 'CHOOSE_INCOME_TAX', mode: 'percent10' })}
          >
            Trả 10% ({formatCash(tenPercent)})
          </button>
          <button
            type="button"
            className="pp-btn pp-btn--lg"
            style={{
              background: 200 < tenPercent ? '#DCFCE7' : '#FFFDF8',
              borderColor: 200 < tenPercent ? '#15803D' : '#1C1F1D',
            }}
            onClick={() => onDispatch({ type: 'CHOOSE_INCOME_TAX', mode: 'flat200' })}
          >
            Trả $200
          </button>
        </div>
      </div>
    </div>
  );
}
