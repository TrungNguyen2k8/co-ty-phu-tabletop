import { useEffect, useState } from 'react';
import type { DebtState, GameAction, GameState } from '../../types/game';
import { BuildIcon, TradeIcon } from '../icons/GameIcons';
import { formatCash } from './panelUtils';

export interface DebtOverlayProps {
  state: GameState;
  debt: DebtState;
  onOpenPropertyManager: () => void;
  onDispatch: (action: GameAction) => void;
}

export function DebtOverlay({
  state,
  debt,
  onOpenPropertyManager,
  onDispatch,
}: DebtOverlayProps) {
  const [confirmBankrupt, setConfirmBankrupt] = useState(false);
  const debtor = state.players[debt.debtorId];
  const creditorLabel =
    debt.creditorId === 'bank' ? 'Ngân hàng' : state.players[debt.creditorId].name;
  const shortfall = Math.max(0, debt.amount - debtor.cash);
  const canPay = debtor.cash >= debt.amount;

  useEffect(() => {
    if (!confirmBankrupt) return;
    const timer = window.setTimeout(() => setConfirmBankrupt(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmBankrupt]);

  const handleBankruptTap = () => {
    if (!confirmBankrupt) {
      setConfirmBankrupt(true);
      return;
    }
    setConfirmBankrupt(false);
    onDispatch({ type: 'DECLARE_BANKRUPTCY', playerId: debt.debtorId });
  };

  return (
    <div className="pp-overlay animate-card-pop" role="region" aria-label="Giải quyết nợ">
      <div className="pp-overlay-head" style={{ background: '#FEE2E2' }}>
        <div className="pp-overlay-title" style={{ color: '#991B1B' }}>
          <span>CẦN THANH TOÁN</span>
          <span style={{ fontWeight: 700, color: '#434944' }}>• {creditorLabel}</span>
        </div>
        <span className="pp-status-badge pp-status-badge--debt">
          {shortfall > 0 ? `THIẾU ${formatCash(shortfall)}` : 'ĐỦ TIỀN TRẢ'}
        </span>
      </div>

      <div className="pp-overlay-row">
        <div className="pp-prompt-text">
          <div className="pp-prompt-title" style={{ color: '#B91C1C' }}>
            Phải trả {formatCash(debt.amount)}
          </div>
          <div className="pp-prompt-sub" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {debt.reason} • Tiền mặt: <strong>{formatCash(debtor.cash)}</strong>
          </div>
        </div>

        <div className="pp-cta-group" style={{ flexShrink: 0 }}>
          <button
            type="button"
            className="pp-btn pp-btn--neutral"
            onClick={onOpenPropertyManager}
          >
            <BuildIcon size={15} />
            Bán nhà / Thế chấp
          </button>
          <button
            type="button"
            className="pp-btn pp-btn--neutral"
            onClick={() => onDispatch({ type: 'OPEN_TRADE', fromId: debt.debtorId })}
          >
            <TradeIcon size={15} />
            Giao dịch
          </button>
          <button
            type="button"
            className="pp-btn pp-btn--primary"
            disabled={!canPay}
            onClick={() => onDispatch({ type: 'PAY_DEBT' })}
          >
            Thanh toán
          </button>
          <button
            type="button"
            className="pp-btn pp-btn--danger"
            style={
              confirmBankrupt
                ? { background: '#7F1D1D', borderColor: '#1C1F1D' }
                : undefined
            }
            onClick={handleBankruptTap}
          >
            {confirmBankrupt ? 'Xác nhận?' : 'Phá sản'}
          </button>
        </div>
      </div>
    </div>
  );
}
