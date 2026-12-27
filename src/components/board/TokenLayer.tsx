import { useEffect, useRef, useState } from 'react';
import type { BoardEffectPopup, PlayerId, PlayerState } from '../../types/game';
import { TokenSvg } from '../icons/GameIcons';
import { getTokenCoords } from './boardLayout';

export interface TokenLayerProps {
  players: Record<PlayerId, PlayerState>;
  displayPositions: Record<PlayerId, number>;
  displayInJail: Record<PlayerId, boolean>;
  jailFlightPlayerId: PlayerId | null;
  boardPopups: BoardEffectPopup[];
  currentPlayerId: PlayerId;
}

function useHopFlag(pos: number, disabled: boolean): boolean {
  const prevRef = useRef(pos);
  const [hopping, setHopping] = useState(false);

  useEffect(() => {
    if (prevRef.current === pos) return;
    prevRef.current = pos;
    if (disabled) {
      setHopping(false);
      return;
    }
    setHopping(false);
    const raf = window.requestAnimationFrame(() => setHopping(true));
    const timer = window.setTimeout(() => setHopping(false), 260);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [pos, disabled]);

  return hopping;
}

function clampPopupPercent(value: number): number {
  return Math.max(11, Math.min(89, value));
}

export function TokenLayer({
  players,
  displayPositions,
  displayInJail,
  jailFlightPlayerId,
  boardPopups,
  currentPlayerId,
}: TokenLayerProps) {
  const p1 = players.p1;
  const p2 = players.p2;
  const p1Pos = displayPositions.p1;
  const p2Pos = displayPositions.p2;
  const p1Jail = displayInJail.p1;
  const p2Jail = displayInJail.p2;

  const p1Hop = useHopFlag(p1Pos, jailFlightPlayerId === 'p1');
  const p2Hop = useHopFlag(p2Pos, jailFlightPlayerId === 'p2');

  const sameArea =
    p1Pos === p2Pos && (p1Pos !== 10 || p1Jail === p2Jail);

  const items: Array<{ player: PlayerState; pos: number; inJail: boolean; hopping: boolean }> = [
    { player: p1, pos: p1Pos, inJail: p1Jail, hopping: p1Hop },
    { player: p2, pos: p2Pos, inJail: p2Jail, hopping: p2Hop },
  ];

  // Render active player on top if slightly overlapping
  items.sort((a, b) =>
    a.player.id === currentPlayerId ? 1 : b.player.id === currentPlayerId ? -1 : 0,
  );

  return (
    <div className="token-layer" aria-hidden="true">
      {items.map(({ player, pos, inJail, hopping }) => {
        const isJailFlight = jailFlightPlayerId === player.id;
        const coords = getTokenCoords(pos, player.id, {
          inJail: inJail && pos === 10,
          sharedWithOther: sameArea,
        });
        const isCurrent = player.id === currentPlayerId;

        return (
          <div
            key={player.id}
            className={`token-pawn-mover ${isJailFlight ? 'token-pawn-mover--jail-flight' : hopping ? 'animate-pawn-hop' : ''}`}
            style={{
              left: `${coords.xPct}%`,
              top: `${coords.yPct}%`,
              zIndex: isJailFlight ? 6 : isCurrent ? 3 : 2,
            }}
          >
            <div
              className={`token-pawn-badge ${isCurrent ? 'token-pawn-badge--active' : ''}`}
              style={{ ['--pawn-color' as string]: player.color }}
            >
              <TokenSvg tokenId={player.tokenId} color={player.color} size={22} />
              <span
                className="token-pawn-tag"
                style={{ backgroundColor: player.color }}
              >
                {player.id === 'p1' ? 'P1' : 'P2'}
              </span>
            </div>
          </div>
        );
      })}

      {/* On-pawn floating effect popups (-$X, +$200, VÀO TÙ!, Nợ $X) */}
      {boardPopups.map((popup) => {
        const coords = getTokenCoords(popup.tileId, popup.playerId, {
          inJail: popup.tone === 'jail' && popup.tileId === 10,
          sharedWithOther: false,
        });
        const xPct = clampPopupPercent(coords.xPct);
        const yPct = clampPopupPercent(coords.yPct);

        return (
          <div
            key={popup.id}
            className="board-popup-anchor"
            style={{
              left: `${xPct}%`,
              top: `${yPct}%`,
            }}
          >
            <div
              className={
                popup.playerId === 'p1'
                  ? 'board-popup-rotator board-popup-rotator--p1'
                  : 'board-popup-rotator board-popup-rotator--p2'
              }
            >
              <div className={`board-effect-popup board-effect-popup--${popup.tone}`}>
                {popup.text}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
