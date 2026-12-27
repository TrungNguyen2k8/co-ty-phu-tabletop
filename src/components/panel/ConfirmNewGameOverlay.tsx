export interface ConfirmNewGameOverlayProps {
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmNewGameOverlay({ onConfirm, onCancel }: ConfirmNewGameOverlayProps) {
  return (
    <div
      className="pp-overlay pp-overlay--confirm animate-card-pop"
      role="alertdialog"
      aria-label="Xác nhận bắt đầu ván mới"
    >
      <div className="pp-overlay-row">
        <div className="pp-prompt-text">
          <div className="pp-prompt-title" style={{ color: '#B91C1C' }}>
            Bắt đầu ván mới?
          </div>
          <div className="pp-prompt-sub">
            Tiến trình ván đấu hiện tại sẽ bị xóa và quay về màn hình chọn nhân vật.
          </div>
        </div>

        <div className="pp-cta-group">
          <button
            type="button"
            className="pp-btn pp-btn--neutral pp-btn--lg"
            onClick={onCancel}
          >
            Hủy
          </button>
          <button
            type="button"
            className="pp-btn pp-btn--danger pp-btn--lg"
            onClick={onConfirm}
          >
            Xác nhận
          </button>
        </div>
      </div>
    </div>
  );
}
