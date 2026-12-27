import React from 'react';
import type { PlayerState } from '../../types/game';
import { TokenSvg, TrophyIcon } from '../icons/GameIcons';

export interface VictoryScreenProps {
  winner: PlayerState;
  loser: PlayerState;
  turnCount: number;
  winnerNetWorth: number;
  loserNetWorth: number;
  winnerPropertyCount: number;
  loserPropertyCount: number;
  onNewGame: () => void;
}

function formatMoney(amount: number): string {
  const abs = Math.abs(Math.round(amount)).toLocaleString('vi-VN');
  return amount < 0 ? `-$${abs}` : `$${abs}`;
}

interface SummaryCardProps {
  player: PlayerState;
  netWorth: number;
  propertyCount: number;
  isWinner: boolean;
}

function PlayerSummaryCard({
  player,
  netWorth,
  propertyCount,
  isWinner,
}: SummaryCardProps) {
  const statusLabel = isWinner ? 'Quán quân' : player.bankrupt ? 'Phá sản' : 'Về nhì';

  return (
    <div
      className="flex flex-col rounded-xl border-2 p-3"
      style={{
        backgroundColor: isWinner ? '#ECFDF3' : '#FAF7F0',
        borderColor: isWinner ? player.color : 'rgba(28,31,29,0.3)',
        boxShadow: isWinner ? `0 0 0 2px ${player.color}28` : 'none',
      }}
    >
      <div className="mb-2.5 flex items-center gap-2.5">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 bg-white"
          style={{ borderColor: player.color }}
        >
          <TokenSvg tokenId={player.tokenId} color={player.color} size={28} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-[#1C1F1D]/25"
              style={{ backgroundColor: player.color }}
            />
            <p className="truncate text-sm font-black text-[#1C1F1D]">{player.name}</p>
          </div>
          <span
            className="mt-0.5 inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-extrabold tracking-wider uppercase"
            style={{
              backgroundColor: isWinner ? '#15803D' : '#1C1F1D',
              color: '#FFFFFF',
              opacity: isWinner ? 1 : 0.72,
            }}
          >
            {statusLabel}
          </span>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-1.5 text-xs">
        <div className="flex items-center justify-between rounded-lg border border-[#1C1F1D]/12 bg-white/85 px-2.5 py-1.5">
          <dt className="font-semibold text-[#1C1F1D]/70">Tổng tài sản</dt>
          <dd className="text-sm font-black text-[#1C1F1D]">{formatMoney(netWorth)}</dd>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-[#1C1F1D]/12 bg-white/85 px-2.5 py-1.5">
          <dt className="font-semibold text-[#1C1F1D]/70">Tiền mặt</dt>
          <dd className="font-extrabold text-[#1C1F1D]">{formatMoney(player.cash)}</dd>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-[#1C1F1D]/12 bg-white/85 px-2.5 py-1.5">
          <dt className="font-semibold text-[#1C1F1D]/70">Bất động sản</dt>
          <dd className="font-extrabold text-[#1C1F1D]">{propertyCount} ô</dd>
        </div>
      </dl>
    </div>
  );
}

export function VictoryScreen({
  winner,
  loser,
  turnCount,
  winnerNetWorth,
  loserNetWorth,
  winnerPropertyCount,
  loserPropertyCount,
  onNewGame,
}: VictoryScreenProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-heading"
      className="fixed inset-0 flex items-center justify-center overflow-hidden bg-[#1C1F1D]/55 p-4 backdrop-blur-[3px]"
      style={{
        zIndex: 60,
        fontFamily: "'Be Vietnam Pro', 'Nunito', 'Segoe UI', system-ui, sans-serif",
      }}
    >
      {/* Subtle static SVG confetti accents */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1000 700"
        className="pointer-events-none fixed inset-0 h-full w-full opacity-55"
        preserveAspectRatio="xMidYMid slice"
      >
        <rect x="90" y="70" width="18" height="10" rx="2" fill="#FDD835" transform="rotate(24 99 75)" />
        <rect x="170" y="160" width="14" height="8" rx="2" fill="#E85D26" transform="rotate(-18 177 164)" />
        <circle cx="135" cy="270" r="6" fill="#29B6F6" />
        <rect x="75" y="420" width="16" height="9" rx="2" fill="#1E8E4E" transform="rotate(35 83 424)" />
        <circle cx="185" cy="560" r="7" fill="#D32F2F" />
        <rect x="880" y="95" width="18" height="10" rx="2" fill="#1E8E4E" transform="rotate(-28 889 100)" />
        <circle cx="820" cy="180" r="7" fill="#FDD835" />
        <rect x="905" y="300" width="15" height="9" rx="2" fill="#D32F2F" transform="rotate(22 912 304)" />
        <circle cx="860" cy="480" r="6" fill="#29B6F6" />
        <rect x="805" y="590" width="16" height="9" rx="2" fill="#E85D26" transform="rotate(-32 813 594)" />
      </svg>

      <div
        className="relative flex max-h-[calc(100dvh-32px)] w-full max-w-[660px] flex-col gap-3 rounded-2xl border-2 border-[#1C1F1D] bg-[#FDFBF5] p-4 sm:p-5"
        style={{
          boxShadow:
            'inset 0 0 0 3px #FAF7F0, inset 0 0 0 5px rgba(28,31,29,0.22), 0 18px 40px rgba(0,0,0,0.35)',
        }}
      >
        {/* Top celebratory banner */}
        <div
          className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#1C1F1D] px-4 py-3 text-white shadow-[0_4px_0_rgba(28,31,29,0.22)]"
          style={{ backgroundColor: winner.color }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-[#1C1F1D]/25 bg-[#FAF7F0] shadow-inner">
              <TrophyIcon size={36} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold tracking-widest text-white/90 uppercase">
                Kết thúc ván đấu
              </p>
              <h2
                id="victory-heading"
                className="truncate text-2xl font-black leading-tight tracking-wide uppercase drop-shadow-[0_2px_0_rgba(0,0,0,0.2)] sm:text-3xl"
              >
                CHIẾN THẮNG!
              </h2>
              <p className="truncate text-sm font-bold text-white/95">
                Chúc mừng {winner.name}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-center gap-1 rounded-xl border border-white/40 bg-black/20 px-3 py-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FAF7F0]">
              <TokenSvg tokenId={winner.tokenId} color={winner.color} size={28} />
            </div>
            <span className="text-[10px] font-extrabold tracking-wider text-white/95 uppercase">
              {turnCount} lượt
            </span>
          </div>
        </div>

        {/* Turn badge */}
        <div className="flex items-center justify-center gap-2 rounded-lg border border-[#1C1F1D]/15 bg-[#D7EAD8]/70 px-3 py-1.5 text-xs font-bold text-[#1C1F1D]">
          <span>Tổng số lượt chơi:</span>
          <span className="rounded bg-[#1C1F1D] px-2 py-0.5 text-xs font-black text-white">
            {turnCount}
          </span>
          {loser.bankrupt && (
            <span className="text-[#B91C1C]">• {loser.name} đã phá sản</span>
          )}
        </div>

        {/* Comparison Grid */}
        <div className="grid grid-cols-2 gap-3">
          <PlayerSummaryCard
            player={winner}
            netWorth={winnerNetWorth}
            propertyCount={winnerPropertyCount}
            isWinner={true}
          />
          <PlayerSummaryCard
            player={loser}
            netWorth={loserNetWorth}
            propertyCount={loserPropertyCount}
            isWinner={false}
          />
        </div>

        {/* Primary CTA */}
        <button
          type="button"
          onClick={onNewGame}
          className="flex min-h-[52px] w-full items-center justify-center rounded-xl border-2 border-[#1C1F1D] bg-[#15803D] px-5 py-3 text-base font-black tracking-wider text-white uppercase shadow-[0_4px_0_#0D5126] transition hover:bg-[#166534] active:translate-y-[2px] active:shadow-[0_2px_0_#0D5126] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2"
        >
          CHƠI VÁN MỚI
        </button>
      </div>
    </div>
  );
}
