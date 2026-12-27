import { useEffect, useState } from 'react';

export interface DiceBoxProps {
  dice: [number, number];
  isRolling: boolean;
  canRoll: boolean;
  prompt?: string;
  onRoll: () => void;
}

const PIP_MAP: Record<number, ReadonlyArray<[number, number]>> = {
  1: [[28, 28]],
  2: [
    [16, 16],
    [40, 40],
  ],
  3: [
    [16, 16],
    [28, 28],
    [40, 40],
  ],
  4: [
    [16, 16],
    [40, 16],
    [16, 40],
    [40, 40],
  ],
  5: [
    [16, 16],
    [40, 16],
    [28, 28],
    [16, 40],
    [40, 40],
  ],
  6: [
    [16, 14.5],
    [40, 14.5],
    [16, 28],
    [40, 28],
    [16, 41.5],
    [40, 41.5],
  ],
};

function DieFaceSvg({
  value,
  rollingClass,
  idSuffix,
}: {
  value: number;
  rollingClass: string;
  idSuffix: string;
}) {
  const safeVal = Math.min(6, Math.max(1, Math.round(value)));
  const pips = PIP_MAP[safeVal] ?? PIP_MAP[1];
  const gradId = `die-grad-${idSuffix}`;

  return (
    <svg
      viewBox="0 0 56 56"
      className={`dice-die ${rollingClass}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="58%" stopColor="#FAF5E8" />
          <stop offset="100%" stopColor="#E4DAC3" />
        </linearGradient>
      </defs>
      {/* Subtle 3D bevel base */}
      <rect
        x="2"
        y="3"
        width="52"
        height="51"
        rx="11"
        fill="#CBC0A6"
        stroke="#1C1F1D"
        strokeWidth="2.2"
      />
      {/* Top ivory face */}
      <rect
        x="2.5"
        y="2"
        width="51"
        height="49"
        rx="10.5"
        fill={`url(#${gradId})`}
        stroke="#1C1F1D"
        strokeWidth="1.8"
      />
      {/* Inner highlight rim */}
      <rect
        x="6"
        y="5.5"
        width="44"
        height="42"
        rx="7.5"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.4"
        strokeOpacity="0.8"
      />
      {/* Pips */}
      {pips.map(([cx, cy], idx) => (
        <g key={idx}>
          <circle
            cx={cx}
            cy={cy + 0.7}
            r={safeVal === 1 ? 6.2 : 4.7}
            fill="rgba(255,255,255,0.75)"
          />
          <circle
            cx={cx}
            cy={cy}
            r={safeVal === 1 ? 5.9 : 4.5}
            fill={safeVal === 1 ? '#C8282B' : '#1C1F1D'}
          />
          <circle
            cx={cx - 1.3}
            cy={cy - 1.3}
            r={safeVal === 1 ? 1.5 : 1.1}
            fill="#FFFFFF"
            fillOpacity={safeVal === 1 ? '0.35' : '0.22'}
          />
        </g>
      ))}
    </svg>
  );
}

export function DiceBox({
  dice,
  isRolling,
  canRoll,
  prompt,
  onRoll,
}: DiceBoxProps) {
  const [spinDice, setSpinDice] = useState<[number, number]>(dice);

  useEffect(() => {
    if (!isRolling) {
      setSpinDice(dice);
      return;
    }
    const timer = window.setInterval(() => {
      setSpinDice([
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
      ]);
    }, 75);
    return () => window.clearInterval(timer);
  }, [isRolling, dice]);

  const shown = isRolling ? spinDice : dice;
  const total = dice[0] + dice[1];
  const isDouble = dice[0] === dice[1];
  const interactive = canRoll && !isRolling;
  const labelText = prompt ?? 'Chạm để đổ';

  if (interactive) {
    return (
      <button
        type="button"
        onClick={onRoll}
        className="dice-box dice-box--interactive animate-dice-glow"
        aria-label={`${labelText} xúc xắc`}
      >
        <div className="dice-row">
          <DieFaceSvg value={shown[0]} rollingClass="" idSuffix="a" />
          <DieFaceSvg value={shown[1]} rollingClass="" idSuffix="b" />
        </div>
        <span className="dice-prompt">{labelText}</span>
      </button>
    );
  }

  return (
    <div
      className="dice-box dice-box--idle"
      role="status"
      aria-live="polite"
      aria-label={
        isRolling
          ? 'Đang đổ xúc xắc'
          : `Kết quả xúc xắc: ${dice[0]} và ${dice[1]}, tổng ${total}`
      }
    >
      <div className="dice-row">
        <DieFaceSvg
          value={shown[0]}
          rollingClass={isRolling ? 'animate-dice-tumble' : ''}
          idSuffix="a"
        />
        <DieFaceSvg
          value={shown[1]}
          rollingClass={isRolling ? 'animate-dice-tumble-alt' : ''}
          idSuffix="b"
        />
      </div>
      <span className="dice-total-chip">
        {isRolling
          ? 'Đang đổ...'
          : `${dice[0]} + ${dice[1]} = ${total}${isDouble ? ' (Đôi)' : ''}`}
      </span>
    </div>
  );
}
