import React, { useState } from 'react';
import { PLAYER_COLORS, TOKENS } from '../../data/tokensData';
import type { PlayerSetupInput, SetupConfig, TokenId } from '../../types/game';
import { TokenSvg } from '../icons/GameIcons';

export interface SetupScreenProps {
  hasSavedGame?: boolean;
  savedSummary?: string;
  onStartGame: (config: SetupConfig) => void;
  onResumeSaved?: () => void;
}

const DEFAULT_P1: PlayerSetupInput = {
  name: 'Người chơi 1',
  tokenId: 'car',
  color: '#D32F2F',
};

const DEFAULT_P2: PlayerSetupInput = {
  name: 'Người chơi 2',
  tokenId: 'hat',
  color: '#1976D2',
};

function formatCash(amount: number): string {
  return `$${amount.toLocaleString('vi-VN')}`;
}

interface PlayerCardProps {
  label: string;
  seatHint: string;
  playerKey: 'p1' | 'p2';
  value: PlayerSetupInput;
  opponentValue: PlayerSetupInput;
  onNameChange: (name: string) => void;
  onSelectToken: (tokenId: TokenId) => void;
  onSelectColor: (hex: string) => void;
}

function PlayerSetupCard({
  label,
  seatHint,
  playerKey,
  value,
  opponentValue,
  onNameChange,
  onSelectToken,
  onSelectColor,
}: PlayerCardProps) {
  const inputId = `setup-name-${playerKey}`;
  const opponentLabel = playerKey === 'p1' ? 'P2' : 'P1';
  const currentBadge = playerKey === 'p1' ? 'P1' : 'P2';
  const accentColor = value.color;

  return (
    <section
      aria-label={label}
      className="flex h-full min-h-0 flex-col justify-between rounded-2xl border-2 border-[#1C1F1D] bg-[#FDFBF5] p-3 shadow-[0_6px_0_rgba(28,31,29,0.16)] lg:p-4"
      style={{
        boxShadow: 'inset 0 0 0 3px #FAF7F0, inset 0 0 0 4px rgba(28,31,29,0.22), 0 6px 0 rgba(28,31,29,0.14)',
      }}
    >
      {/* Header strip */}
      <div>
        <div
          className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#1C1F1D] px-3 py-2 text-white"
          style={{ backgroundColor: accentColor }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#1C1F1D]/25 bg-[#FAF7F0]">
              <TokenSvg tokenId={value.tokenId} color={accentColor} size={28} />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-extrabold leading-tight tracking-wide uppercase">
                {label}
              </h2>
              <p className="truncate text-[11px] font-semibold text-white/90">{seatHint}</p>
            </div>
          </div>
          <span className="shrink-0 rounded-md border border-white/50 bg-black/20 px-2 py-0.5 text-[11px] font-extrabold tracking-wider">
            {currentBadge}
          </span>
        </div>

        {/* Name input */}
        <div className="mb-2.5">
          <label
            htmlFor={inputId}
            className="mb-1 block text-xs font-bold tracking-wide text-[#1C1F1D]/80 uppercase"
          >
            Tên người chơi
          </label>
          <input
            id={inputId}
            type="text"
            value={value.name}
            maxLength={22}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder={label}
            className="h-10 w-full rounded-lg border-2 border-[#1C1F1D]/70 bg-white px-3 text-sm font-bold text-[#1C1F1D] outline-none transition focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/25"
            style={{ userSelect: 'text', WebkitUserSelect: 'text' }}
          />
        </div>

        {/* Token picker */}
        <div className="mb-2.5">
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <span className="text-xs font-bold tracking-wide text-[#1C1F1D]/80 uppercase">
              Chọn quân cờ
            </span>
            <span className="text-[11px] font-medium text-[#1C1F1D]/55">
              Chạm quân đối thủ để đổi
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {TOKENS.map((token) => {
              const isSelected = value.tokenId === token.id;
              const isTakenByOpponent = opponentValue.tokenId === token.id;
              const displayColor = isSelected
                ? value.color
                : isTakenByOpponent
                  ? opponentValue.color
                  : '#374151';

              return (
                <button
                  key={token.id}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${label}: chọn quân ${token.name}${isTakenByOpponent ? ` (đổi với ${opponentLabel})` : ''}`}
                  onClick={() => onSelectToken(token.id)}
                  className="relative flex min-h-[62px] flex-col items-center justify-center gap-1 rounded-xl border-2 px-1.5 py-1.5 text-center transition active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]"
                  style={{
                    backgroundColor: isSelected ? '#ECFDF3' : isTakenByOpponent ? '#F4F1E8' : '#FFFFFF',
                    borderColor: isSelected ? accentColor : isTakenByOpponent ? 'rgba(28,31,29,0.35)' : 'rgba(28,31,29,0.22)',
                    boxShadow: isSelected ? `0 0 0 2px ${accentColor}33` : 'none',
                  }}
                >
                  {isTakenByOpponent && (
                    <span
                      className="absolute top-1 right-1 rounded px-1 py-px text-[9px] font-extrabold leading-none text-white"
                      style={{ backgroundColor: opponentValue.color }}
                    >
                      {opponentLabel}
                    </span>
                  )}
                  <TokenSvg tokenId={token.id} color={displayColor} size={26} />
                  <span className="text-[11px] font-bold leading-tight text-[#1C1F1D]">
                    {token.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Color picker */}
      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <span className="text-xs font-bold tracking-wide text-[#1C1F1D]/80 uppercase">
            Chọn màu đại diện
          </span>
          <span className="text-[11px] font-semibold text-[#1C1F1D]/65">
            {PLAYER_COLORS.find((c) => c.hex === value.color)?.name ?? ''}
          </span>
        </div>
        <div className="grid grid-cols-6 gap-2">
          {PLAYER_COLORS.map((color) => {
            const isSelected = value.color === color.hex;
            const isTakenByOpponent = opponentValue.color === color.hex;

            return (
              <button
                key={color.id}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${label}: chọn màu ${color.name}${isTakenByOpponent ? ` (đổi với ${opponentLabel})` : ''}`}
                onClick={() => onSelectColor(color.hex)}
                className="relative flex min-h-[44px] w-full items-center justify-center rounded-xl border-2 transition active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]"
                style={{
                  backgroundColor: color.hex,
                  borderColor: isSelected ? '#1C1F1D' : 'rgba(28,31,29,0.28)',
                  boxShadow: isSelected
                    ? '0 0 0 2px #FAF7F0, 0 0 0 4px #1C1F1D'
                    : 'inset 0 -2px 0 rgba(0,0,0,0.2)',
                }}
              >
                {isSelected && (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M5 12.5L9.5 17L19 7"
                      stroke="#FFFFFF"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
                {isTakenByOpponent && (
                  <span className="rounded bg-black/55 px-1 py-0.5 text-[9px] font-extrabold leading-none text-white">
                    {opponentLabel}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function SetupScreen({
  hasSavedGame = false,
  savedSummary,
  onStartGame,
  onResumeSaved,
}: SetupScreenProps) {
  const [p1, setP1] = useState<PlayerSetupInput>(DEFAULT_P1);
  const [p2, setP2] = useState<PlayerSetupInput>(DEFAULT_P2);
  const [startingCash, setStartingCash] = useState<1500 | 2000>(1500);

  const handleSelectToken = (who: 'p1' | 'p2', tokenId: TokenId) => {
    if (who === 'p1') {
      if (p1.tokenId === tokenId) return;
      if (p2.tokenId === tokenId) {
        const previousP1Token = p1.tokenId;
        setP1((prev) => ({ ...prev, tokenId }));
        setP2((prev) => ({ ...prev, tokenId: previousP1Token }));
      } else {
        setP1((prev) => ({ ...prev, tokenId }));
      }
    } else {
      if (p2.tokenId === tokenId) return;
      if (p1.tokenId === tokenId) {
        const previousP2Token = p2.tokenId;
        setP2((prev) => ({ ...prev, tokenId }));
        setP1((prev) => ({ ...prev, tokenId: previousP2Token }));
      } else {
        setP2((prev) => ({ ...prev, tokenId }));
      }
    }
  };

  const handleSelectColor = (who: 'p1' | 'p2', color: string) => {
    if (who === 'p1') {
      if (p1.color === color) return;
      if (p2.color === color) {
        const previousP1Color = p1.color;
        setP1((prev) => ({ ...prev, color }));
        setP2((prev) => ({ ...prev, color: previousP1Color }));
      } else {
        setP1((prev) => ({ ...prev, color }));
      }
    } else {
      if (p2.color === color) return;
      if (p1.color === color) {
        const previousP2Color = p2.color;
        setP2((prev) => ({ ...prev, color }));
        setP1((prev) => ({ ...prev, color: previousP2Color }));
      } else {
        setP2((prev) => ({ ...prev, color }));
      }
    }
  };

  const handleStart = () => {
    onStartGame({
      startingCash,
      p1: {
        ...p1,
        name: p1.name.trim() || 'Người chơi 1',
      },
      p2: {
        ...p2,
        name: p2.name.trim() || 'Người chơi 2',
      },
    });
  };

  return (
    <main
      className="flex h-[100dvh] w-screen items-center justify-center overflow-hidden bg-[#D7EAD8] p-3 text-[#1C1F1D] lg:p-5"
      style={{
        fontFamily: "'Be Vietnam Pro', 'Nunito', 'Segoe UI', system-ui, sans-serif",
        backgroundImage:
          'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.45) 0%, rgba(215,234,216,0.95) 68%), repeating-linear-gradient(45deg, rgba(28,31,29,0.02) 0, rgba(28,31,29,0.02) 2px, transparent 2px, transparent 14px)',
      }}
    >
      <div className="grid h-full max-h-[680px] w-full max-w-[1220px] grid-cols-[minmax(0,1fr)_minmax(240px,292px)_minmax(0,1fr)] items-stretch gap-3 lg:gap-5">
        {/* Player 1 - Left seat */}
        <PlayerSetupCard
          label="Người chơi 1"
          seatHint="Ngồi cạnh trái tablet (xoay 90°)"
          playerKey="p1"
          value={p1}
          opponentValue={p2}
          onNameChange={(name) => setP1((prev) => ({ ...prev, name }))}
          onSelectToken={(tokenId) => handleSelectToken('p1', tokenId)}
          onSelectColor={(hex) => handleSelectColor('p1', hex)}
        />

        {/* Center control strip */}
        <section
          aria-label="Thiết lập ván chơi"
          className="flex h-full min-h-0 flex-col items-center justify-between rounded-2xl border-2 border-[#1C1F1D] bg-[#FAF7F0] px-4 py-4 text-center"
          style={{
            boxShadow: 'inset 0 0 0 3px #E8E0CC, inset 0 0 0 4px rgba(28,31,29,0.22), 0 6px 0 rgba(28,31,29,0.16)',
          }}
        >
          {/* Classic Monopoly-style Title Banner */}
          <div className="flex w-full flex-col items-center">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#1C1F1D]/25 bg-[#D7EAD8] px-3 py-1 text-[10px] font-extrabold tracking-widest text-[#15803D] uppercase">
              <span>Tabletop • 2 Người</span>
            </div>
            <div className="w-full rounded-xl border-2 border-[#1C1F1D] bg-[#D32F2F] px-3 py-3 shadow-[0_3px_0_rgba(28,31,29,0.28)]">
              <h1 className="text-[28px] font-black leading-none tracking-tight text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.25)] lg:text-[32px]">
                CỜ TỶ PHÚ
              </h1>
            </div>
            <p className="mt-2 text-xs font-bold tracking-wide text-[#1C1F1D]/75">
              Phiên bản Việt Nam • Tabletop 2 Người
            </p>
          </div>

          {/* Starting Cash Selector */}
          <div className="w-full">
            <span className="mb-2 block text-xs font-extrabold tracking-wide text-[#1C1F1D]/80 uppercase">
              Tiền khởi điểm
            </span>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Chọn tiền khởi điểm">
              {([1500, 2000] as const).map((amount) => {
                const active = startingCash === amount;
                return (
                  <button
                    key={amount}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStartingCash(amount)}
                    className="flex min-h-[54px] flex-col items-center justify-center rounded-xl border-2 px-2 py-1.5 transition active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]"
                    style={{
                      backgroundColor: active ? '#15803D' : '#FFFFFF',
                      borderColor: active ? '#1C1F1D' : 'rgba(28,31,29,0.28)',
                      color: active ? '#FFFFFF' : '#1C1F1D',
                      boxShadow: active ? '0 3px 0 rgba(28,31,29,0.28)' : 'none',
                    }}
                  >
                    <span className="text-base font-black leading-tight">{formatCash(amount)}</span>
                    <span
                      className="text-[10px] font-bold"
                      style={{ color: active ? 'rgba(255,255,255,0.88)' : 'rgba(28,31,29,0.58)' }}
                    >
                      {amount === 1500 ? 'Chuẩn' : 'Nhanh hơn'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Versus mini preview */}
          <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#1C1F1D]/20 bg-[#FDFBF5] px-2.5 py-2">
            <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5">
              <span className="truncate text-[11px] font-bold text-[#1C1F1D]">
                {p1.name.trim() || 'P1'}
              </span>
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#1C1F1D]/25 bg-white"
              >
                <TokenSvg tokenId={p1.tokenId} color={p1.color} size={18} />
              </span>
            </div>
            <span className="shrink-0 text-[10px] font-black tracking-widest text-[#1C1F1D]/45">
              VS
            </span>
            <div className="flex min-w-0 flex-1 items-center justify-start gap-1.5">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#1C1F1D]/25 bg-white"
              >
                <TokenSvg tokenId={p2.tokenId} color={p2.color} size={18} />
              </span>
              <span className="truncate text-[11px] font-bold text-[#1C1F1D]">
                {p2.name.trim() || 'P2'}
              </span>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex w-full flex-col gap-2">
            <button
              type="button"
              onClick={handleStart}
              className="flex min-h-[52px] w-full items-center justify-center rounded-xl border-2 border-[#1C1F1D] bg-[#15803D] px-4 py-3 text-sm font-black tracking-wider text-white uppercase shadow-[0_4px_0_#0D5126] transition hover:bg-[#166534] active:translate-y-[2px] active:shadow-[0_2px_0_#0D5126] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2"
            >
              BẮT ĐẦU VÁN CHƠI
            </button>

            {hasSavedGame && onResumeSaved && (
              <button
                type="button"
                onClick={onResumeSaved}
                className="flex min-h-[44px] w-full flex-col items-center justify-center rounded-xl border-2 border-[#1C1F1D]/70 bg-[#FDFBF5] px-3 py-1.5 text-[#1C1F1D] transition hover:bg-[#EFEADF] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]"
              >
                <span className="text-xs font-extrabold tracking-wide uppercase">
                  Tiếp tục ván dở
                </span>
                {savedSummary && (
                  <span className="max-w-full truncate text-[10px] font-semibold text-[#1C1F1D]/65">
                    {savedSummary}
                  </span>
                )}
              </button>
            )}

            <p className="pt-0.5 text-[10px] font-semibold leading-snug text-[#1C1F1D]/55">
              Đặt tablet nằm ngang giữa hai người chơi để trải nghiệm đối diện.
            </p>
          </div>
        </section>

        {/* Player 2 - Right seat */}
        <PlayerSetupCard
          label="Người chơi 2"
          seatHint="Ngồi cạnh phải tablet (xoay -90°)"
          playerKey="p2"
          value={p2}
          opponentValue={p1}
          onNameChange={(name) => setP2((prev) => ({ ...prev, name }))}
          onSelectToken={(tokenId) => handleSelectToken('p2', tokenId)}
          onSelectColor={(hex) => handleSelectColor('p2', hex)}
        />
      </div>
    </main>
  );
}
