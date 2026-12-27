import type { TokenId } from '../../types/game';

export interface TokenSvgProps {
  tokenId: TokenId;
  color: string;
  size?: number;
  className?: string;
}

export function TokenSvg({ tokenId, color, size = 24, className }: TokenSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {tokenId === 'car' && (
        <>
          <path
            d="M4 19.5V16c0-.8.5-1.5 1.3-1.7L8.5 13l3.1-4.3C12 8.1 12.7 7.8 13.4 7.8h6.7c.9 0 1.7.4 2.2 1.1l2.5 3.8 2.4.7c1 .3 1.8 1.2 1.8 2.3v3.8c0 .8-.7 1.5-1.5 1.5H5.5C4.7 21 4 20.3 4 19.5Z"
            fill={color}
            stroke="#1C1F1D"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M10.5 13h11.3l-1.9-3h-7.2l-2.2 3Z" fill="#FFFDF8" fillOpacity="0.88" stroke="#1C1F1D" strokeWidth="1.2" />
          <circle cx="9.8" cy="21" r="3.1" fill="#2A2E2B" stroke="#1C1F1D" strokeWidth="1.6" />
          <circle cx="9.8" cy="21" r="1.2" fill="#FFFDF8" />
          <circle cx="22.5" cy="21" r="3.1" fill="#2A2E2B" stroke="#1C1F1D" strokeWidth="1.6" />
          <circle cx="22.5" cy="21" r="1.2" fill="#FFFDF8" />
          <rect x="26" y="15.6" width="2.2" height="1.8" rx="0.5" fill="#FDE68A" />
        </>
      )}

      {tokenId === 'hat' && (
        <>
          <path
            d="M9.5 6.8c4.2-1.4 8.8-1.4 13 0l-1.2 13.4h-10.6L9.5 6.8Z"
            fill={color}
            stroke="#1C1F1D"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M10.5 16.5h11v3.5h-11v-3.5Z"
            fill="#1C1F1D"
            fillOpacity="0.72"
          />
          <path d="M11 16.5h10" stroke="#FFFDF8" strokeWidth="1.2" strokeOpacity="0.8" />
          <ellipse cx="16" cy="21.2" rx="11.8" ry="3.2" fill={color} stroke="#1C1F1D" strokeWidth="1.8" />
          <ellipse cx="16" cy="6.8" rx="6.5" ry="1.8" fill={color} stroke="#1C1F1D" strokeWidth="1.5" />
        </>
      )}

      {tokenId === 'ship' && (
        <>
          <path
            d="M4.5 19.5h23l-2.6 5.2H7.4l-2.9-5.2Z"
            fill={color}
            stroke="#1C1F1D"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 19.5v-4.8h14.5v4.8H8.5Z"
            fill="#FFFDF8"
            stroke="#1C1F1D"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect x="12" y="10.2" width="4.2" height="4.5" rx="0.5" fill={color} stroke="#1C1F1D" strokeWidth="1.6" />
          <rect x="17.8" y="11.4" width="3.4" height="3.3" rx="0.5" fill={color} stroke="#1C1F1D" strokeWidth="1.5" />
          <path d="M13 8.4c1.2-.8 2.8-.8 3.6 0M18.6 9.6c1-.6 2.1-.6 2.8 0" stroke="#1C1F1D" strokeWidth="1.3" strokeLinecap="round" opacity="0.65" />
          <circle cx="11.5" cy="17.1" r="1" fill="#1C1F1D" />
          <circle cx="15.7" cy="17.1" r="1" fill="#1C1F1D" />
          <circle cx="19.9" cy="17.1" r="1" fill="#1C1F1D" />
          <path d="M5 26.8c2-.9 4-.9 6 0s4 .9 6 0 4-.9 6 0 3 .7 4.2.2" stroke="#1C1F1D" strokeWidth="1.4" strokeLinecap="round" opacity="0.5" />
        </>
      )}

      {tokenId === 'dog' && (
        <>
          <path
            d="M7 14.5L4.5 12c-.5-.5-.6 1.5-.1 3 .4 1.2 1.2 2 2.4 2.3"
            stroke={color}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M7 14.5L4.5 12"
            stroke="#1C1F1D"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M8.5 14.5h9.2l2.1-4.8 1.9-2.8 1.5 2.4 3.4 1.2c.9.3 1.4 1.2 1.1 2.2-.2.7-.8 1.2-1.5 1.3l-2.6.5-1.1 4.1v5.9h-3.1v-4.2h-6.6v4.2H9.7v-6.1l-1.2-4.1Z"
            fill={color}
            stroke="#1C1F1D"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M20.2 9.4l-1.2 3.1" stroke="#1C1F1D" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="22.8" cy="11.2" r="0.95" fill="#1C1F1D" />
          <circle cx="26.8" cy="11.8" r="1.1" fill="#1C1F1D" />
          <path d="M18.6 14.8l2.7 1.1" stroke="#FFFDF8" strokeWidth="1.2" strokeLinecap="round" />
        </>
      )}

      {tokenId === 'boot' && (
        <>
          <path
            d="M9 6.5h8.2v9.8l4.4 2.2c2.1 1 3.8 2.4 4.2 4.3.2 1-.5 1.9-1.5 1.9H8.8c-1 0-1.8-.8-1.8-1.8v-4.8l2-2.2V6.5Z"
            fill={color}
            stroke="#1C1F1D"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M7.2 22.8h18.4v2.3c0 .6-.5 1.1-1.1 1.1H8.3c-.6 0-1.1-.5-1.1-1.1v-2.3Z" fill="#2A2E2B" stroke="#1C1F1D" strokeWidth="1.5" />
          <path d="M12 10.2h5.2M12 13h5.2M14.8 15.8l3.5 1.7" stroke="#FFFDF8" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}

      {tokenId === 'wheelbarrow' && (
        <>
          <path
            d="M4.2 11.5l10 10.2 11.3-3.1"
            stroke="#1C1F1D"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7.5 10.2l16.2-.2-2.2 7.8-9.8 2.4-4.2-10Z"
            fill={color}
            stroke="#1C1F1D"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M12.2 20.5l-1.4 4.2M14.2 21.7v3" stroke="#1C1F1D" strokeWidth="2" strokeLinecap="round" />
          <circle cx="25.2" cy="21.5" r="3.6" fill="#2A2E2B" stroke="#1C1F1D" strokeWidth="1.6" />
          <circle cx="25.2" cy="21.5" r="1.4" fill="#FFFDF8" />
        </>
      )}
    </svg>
  );
}

export function HouseSvg({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M2.5 9.8L10 3.2l7.5 6.6-1.4 1.2V16.8H3.9V11l-1.4-1.2Z" fill="#1B7F3B" stroke="#123C20" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M10 3.2l7.5 6.6-1.4 1.2L10 5.6V3.2Z" fill="#2CA351" />
      <path d="M4.5 10.8H15.5V16H4.5V10.8Z" fill="#166830" />
      <path d="M10 5.4L15.4 10H4.6L10 5.4Z" fill="#289B4B" />
      <rect x="8.3" y="12.2" width="3.4" height="3.8" rx="0.4" fill="#E8F5E9" fillOpacity="0.9" />
    </svg>
  );
}

export function HotelSvg({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 20" fill="none" aria-hidden="true">
      <path d="M1.8 8.8L12 2.2l10.2 6.6-1.5 1.1V17.4H3.3V9.9L1.8 8.8Z" fill="#C8282B" stroke="#5E1012" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M12 2.2l10.2 6.6-1.5 1.1L12 4.4V2.2Z" fill="#E4474A" />
      <rect x="4.5" y="10.2" width="15" height="6.2" fill="#A91D20" />
      <rect x="6.2" y="11.4" width="2.4" height="2" rx="0.3" fill="#FFFDF8" />
      <rect x="10.8" y="11.4" width="2.4" height="2" rx="0.3" fill="#FFFDF8" />
      <rect x="15.4" y="11.4" width="2.4" height="2" rx="0.3" fill="#FFFDF8" />
      <rect x="10.3" y="14.2" width="3.4" height="2.6" rx="0.3" fill="#FDE68A" />
    </svg>
  );
}

export function StationSvg({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="6" y="4" width="16" height="16" rx="3" fill="#2A2E2B" stroke="#1C1F1D" strokeWidth="1.6" />
      <rect x="8.5" y="7" width="11" height="6" rx="1" fill="#E0F2FE" stroke="#1C1F1D" strokeWidth="1.2" />
      <circle cx="10.5" cy="16.5" r="1.6" fill="#FDE68A" />
      <circle cx="17.5" cy="16.5" r="1.6" fill="#FDE68A" />
      <path d="M9 20l-2.5 4.5M19 20l2.5 4.5M7 22.8h14" stroke="#1C1F1D" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function ElectricSvg({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path d="M14 3.2c-4.3 0-7.5 3.1-7.5 7 0 2.5 1.3 4.6 3.1 6.1.6.5 1 1.2 1 2V20h6.8v-1.7c0-.8.4-1.5 1-2 1.8-1.5 3.1-3.6 3.1-6.1 0-3.9-3.2-7-7.5-7Z" fill="#FACC15" stroke="#1C1F1D" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M15.1 6.8l-3.4 4.8h2.6l-.9 4.2 3.6-5h-2.7l.8-4Z" fill="#1C1F1D" />
      <rect x="10.3" y="20" width="7.4" height="3.2" rx="1" fill="#CBD5E1" stroke="#1C1F1D" strokeWidth="1.4" />
      <path d="M11.6 25h4.8" stroke="#1C1F1D" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function WaterSvg({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path d="M4.5 12h11.5c3.2 0 5.5 2.1 5.5 5.2V19h-4v-1.6c0-1-.7-1.4-1.8-1.4H4.5v-4Z" fill="#0EA5E9" stroke="#1C1F1D" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M10.5 12V8.2M7 7.6h7" stroke="#1C1F1D" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M19.5 20.5c0 0-2.6 3.2-2.6 4.7a2.6 2.6 0 0 0 5.2 0c0-1.5-2.6-4.7-2.6-4.7Z" fill="#38BDF8" stroke="#1C1F1D" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

export function TaxSvg({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path d="M14 4L23 11.2 14 24 5 11.2 14 4Z" fill="#E2E8F0" stroke="#1C1F1D" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M5 11.2h18M14 4l-3.8 7.2L14 24l3.8-12.8L14 4Z" stroke="#1C1F1D" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M10.2 11.2L14 4l3.8 7.2h-7.6Z" fill="#BAE6FD" fillOpacity="0.85" />
    </svg>
  );
}

export function ChanceSvg({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M8.8 10.2C8.8 6.9 11.2 4.5 14.3 4.5c3.3 0 5.7 2.2 5.7 5.2 0 2.5-1.4 3.8-3.2 4.9-1.1.7-1.6 1.4-1.6 2.7v.9"
        stroke="#E85D26"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="15.1" cy="22.8" r="2.3" fill="#E85D26" />
    </svg>
  );
}

export function CommunitySvg({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path d="M4.5 11.5h19v10.2c0 1-.8 1.8-1.8 1.8H6.3c-1 0-1.8-.8-1.8-1.8V11.5Z" fill="#1E8E4E" stroke="#1C1F1D" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M4.5 11.5c0-3.3 2.5-5.6 5.8-5.6h7.4c3.3 0 5.8 2.3 5.8 5.6H4.5Z" fill="#22A95D" stroke="#1C1F1D" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M9 6.2v17.2M19 6.2v17.2" stroke="#FDE68A" strokeWidth="2.1" />
      <rect x="11.8" y="10.2" width="4.4" height="4.4" rx="0.8" fill="#FDE68A" stroke="#1C1F1D" strokeWidth="1.4" />
    </svg>
  );
}

export function GoArrowSvg({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 24" fill="none" aria-hidden="true">
      <path
        d="M36 9H14V4.5L3.5 12 14 19.5V15h22V9Z"
        fill="#D12E2E"
        stroke="#1C1F1D"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function JailBarsSvg({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="20" height="20" rx="2" fill="#E5E7EB" stroke="#1C1F1D" strokeWidth="2" />
      <path d="M9 4v20M14 4v20M19 4v20" stroke="#1C1F1D" strokeWidth="2.2" />
      <path d="M4 11h20M4 17h20" stroke="#1C1F1D" strokeWidth="1.4" opacity="0.55" />
    </svg>
  );
}

export function ParkingSvg({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="20" height="20" rx="4" fill="#2563EB" stroke="#1C1F1D" strokeWidth="1.8" />
      <path d="M10.5 21V7h5.2c2.8 0 4.6 1.7 4.6 4.4s-1.8 4.4-4.6 4.4h-5.2" stroke="#FFFDF8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function GoToJailSvg({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <circle cx="14" cy="14" r="10.5" fill="#DC2626" stroke="#1C1F1D" strokeWidth="1.8" />
      <path d="M9 9.5h10v9H9v-9Z" fill="#FFFDF8" stroke="#1C1F1D" strokeWidth="1.5" />
      <path d="M12.3 9.5v9M15.7 9.5v9" stroke="#1C1F1D" strokeWidth="1.6" />
      <path d="M7.5 20.5L20.5 7.5" stroke="#FDE68A" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function FullscreenIcon({ isFullscreen, size = 18 }: { isFullscreen: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      {isFullscreen ? (
        <path
          d="M7.5 3.5v4h-4M12.5 3.5v4h4M7.5 16.5v-4h-4M12.5 16.5v-4h4"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M3.5 7.5v-4h4M16.5 7.5v-4h-4M3.5 12.5v4h4M16.5 12.5v4h-4"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function SoundIcon({ enabled, size = 18 }: { enabled: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M3.5 8h3l4-3.5v11L6.5 12h-3V8Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {enabled ? (
        <>
          <path d="M13.2 7.2a4 4 0 0 1 0 5.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M15.6 5a7 7 0 0 1 0 10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : (
        <path d="M13.2 7.5l4.2 5M17.4 7.5l-4.2 5" stroke="#B91C1C" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function NewGameIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M16 10a6 6 0 1 1-1.7-4.2"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M16 3.5v3.4h-3.4"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CloseIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}

export function JailCardIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="2.5" y="4.5" width="15" height="11" rx="2" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.5" />
      <circle cx="7.5" cy="10" r="2" stroke="#92400E" strokeWidth="1.5" />
      <path d="M9.5 10h5M12.5 10v2" stroke="#92400E" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function TrophyIcon({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path
        d="M12 7h16v9c0 4.8-3.4 8.5-8 8.5s-8-3.7-8-8.5V7Z"
        fill="#FACC15"
        stroke="#713F12"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M12 10H7.5c0 4.5 2 7 4.5 7.5M28 10h4.5c0 4.5-2 7-4.5 7.5" stroke="#CA8A04" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M20 24.5v5.5M14 33h12l-1.5-3h-9L14 33Z" fill="#EAB308" stroke="#713F12" strokeWidth="2" strokeLinejoin="round" />
      <path d="M20 11l1.2 2.5 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4L20 11Z" fill="#FFFDF8" />
    </svg>
  );
}

export function TradeIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M3.5 7h12.5m0 0l-3-3m3 3l-3 3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16.5 13H4m0 0l3-3m-3 3l3 3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BuildIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M3.2 9.8L10 3.8l6.8 6v6.7H3.2V9.8Z" fill="#1B7F3B" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M8 16.5v-4.2h4v4.2" stroke="#FFFDF8" strokeWidth="1.4" />
    </svg>
  );
}
