import type {
  BoardEffectPopup,
  BoardTile as BoardTileData,
  GameState,
  PlayerId,
} from '../../types/game';
import { BoardTile } from './BoardTile';
import { CenterBoard } from './CenterBoard';
import { TokenLayer } from './TokenLayer';

export interface BoardProps {
  state: GameState;
  tiles: readonly BoardTileData[];
  displayPositions: Record<PlayerId, number>;
  displayInJail: Record<PlayerId, boolean>;
  jailFlightPlayerId: PlayerId | null;
  boardPopups: BoardEffectPopup[];
  isDiceRolling: boolean;
  canRollDice: boolean;
  dicePrompt?: string;
  onRollDice: () => void;
  onSelectTile: (tileId: number) => void;
  soundEnabled: boolean;
  isFullscreen: boolean;
  onToggleSound: () => void;
  onToggleFullscreen: () => void;
  onRequestNewGame: () => void;
}

export function Board({
  state,
  tiles,
  displayPositions,
  displayInJail,
  jailFlightPlayerId,
  boardPopups,
  isDiceRolling,
  canRollDice,
  dicePrompt,
  onRollDice,
  onSelectTile,
  soundEnabled,
  isFullscreen,
  onToggleSound,
  onToggleFullscreen,
  onRequestNewGame,
}: BoardProps) {
  return (
    <div className="board-frame">
      <div className="board-surface">
        <div className="board-grid" role="region" aria-label="Bàn cờ Cờ Tỷ Phú">
          {tiles.map((tile) => {
            const ownership = state.properties[tile.id];
            const ownerColor = ownership?.owner
              ? state.players[ownership.owner].color
              : null;

            return (
              <BoardTile
                key={tile.id}
                tile={tile}
                ownership={ownership}
                ownerColor={ownerColor}
                isActiveTile={state.activeTileId === tile.id}
                onSelectTile={onSelectTile}
              />
            );
          })}

          <CenterBoard
            dice={state.dice}
            isRolling={isDiceRolling}
            canRoll={canRollDice}
            dicePrompt={dicePrompt}
            onRoll={onRollDice}
            soundEnabled={soundEnabled}
            isFullscreen={isFullscreen}
            onToggleSound={onToggleSound}
            onToggleFullscreen={onToggleFullscreen}
            onRequestNewGame={onRequestNewGame}
          />

          <TokenLayer
            players={state.players}
            displayPositions={displayPositions}
            displayInJail={displayInJail}
            jailFlightPlayerId={jailFlightPlayerId}
            boardPopups={boardPopups}
            currentPlayerId={state.currentPlayerId}
          />
        </div>
      </div>
    </div>
  );
}
