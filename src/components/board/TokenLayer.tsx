import { useEffect, useRef, useState } from 'react';
import type { PlayerId, PlayerState } from '../../types/game';
import { TokenSvg } from '../icons/GameIcons';
import { getTokenCoords } from './boardLayout';

export interface TokenLayerProps {
  players: Record<PlayerId, PlayerState>;
  displayPositions: Record<PlayerId, number>;
  currentPlayerId: PlayerId;
}

function useHopFlag(pos: number): boolean {
  const prevRef = useRef(pos);
  const [hopping, setHopping] = useState(false);

  useEffect(() => {
    if (prevRef.current === pos) return;
    prevRef.current = pos;
    setHopping(false);
    const raf = window.requestAnimationFrame(() => setHopping(true));
    const timer = window.setTimeout(() => setHopping(false), 260);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [pos]);

  return hopping;
}

export function TokenLayer({
  players,
  displayPositions,
  currentPlayerId,
}: TokenLayerProps) {
  const p1 = players.p1;
  const p2 = players.p2;
  const p1Pos = displayPositions.p1;
  const p2Pos = displayPositions.p2;

  const p1Hop = useHopFlag(p1Pos);
  const p2Hop = useHopFlag(p2Pos);

  const sameArea =
    p1Pos === p2Pos && (p1Pos !== 10 || p1.inJail === p2.inJail);

  const items: Array<{ player: PlayerState; pos: number; hopping: boolean }> = [
    { player: p1, pos: p1Pos, hopping: p1Hop },
    { player: p2, pos: p2Pos, hopping: p2Hop },
  ];

  // Render active player on top if slightly overlapping
  items.sort((a, b) =>
    a.player.id === currentPlayerId ? 1 : b.player.id === currentPlayerId ? -1 : 0
  );

  return (
    <div className="token-layer" aria-hidden="true">
      {items.map(({ player, pos, hopping }) => {
        const coords = getTokenCoords(pos, player.id, {
          inJail: player.inJail && pos === 10,
          sharedWithOther: sameArea,
        });
        const isCurrent = player.id === currentPlayerId;

        return (
          <div
            key={player.id}
            className={`token-pawn-mover ${hopping ? 'animate-pawn-hop' : ''}`}
            style={{
              left: `${coords.xPct}%`,
              top: `${coords.yPct}%`,
              zIndex: isCurrent ? 3 : 2,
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
    </div>
  );
}
