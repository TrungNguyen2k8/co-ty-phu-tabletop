import { Board } from './components/board/Board';
import { TitleDeedModal } from './components/board/TitleDeedModal';
import { PlayerPanel } from './components/panel/PlayerPanel';
import { SetupScreen } from './components/screens/SetupScreen';
import { VictoryScreen } from './components/screens/VictoryScreen';
import { BOARD_TILES, getTileById } from './data/boardData';
import {
  computeNetWorth,
  getOwnedTileIds,
  hasCompleteColorGroup,
} from './engine/selectors';
import { useGameController } from './hooks/useGameController';

export function App() {
  const controller = useGameController();
  const { state } = controller;

  if (state.phase === 'SETUP') {
    return <SetupScreen onStartGame={controller.startGame} />;
  }

  const inspectedTile =
    controller.inspectedTileId !== null ? getTileById(controller.inspectedTileId) : null;
  const inspectedOwnership =
    inspectedTile !== null ? state.properties[inspectedTile.id] : undefined;
  const inspectedOwner =
    inspectedOwnership?.owner ? state.players[inspectedOwnership.owner] : null;
  const inspectedHasMonopoly = Boolean(
    inspectedTile?.colorGroup &&
      inspectedOwner &&
      hasCompleteColorGroup(state, inspectedOwner.id, inspectedTile.colorGroup),
  );

  const isGameOver = state.phase === 'GAME_OVER';
  const winnerId = state.winnerId ?? 'p1';
  const loserId = winnerId === 'p1' ? 'p2' : 'p1';

  return (
    <main className="tabletop-shell">
      <section className="player-slot player-slot--p1" aria-label="Bảng điều khiển người chơi 1">
        <div className="player-stage">
          <PlayerPanel
            playerId="p1"
            state={state}
            displayCash={controller.displayCash.p1}
            displayInJail={controller.displayInJail.p1}
            isAnimatingMove={controller.isAnimatingMove}
            isDiceRolling={controller.isDiceRolling}
            floatingCashEvents={controller.floatingCashEventsByPlayer.p1}
            showConfirmNewGame={
              controller.showConfirmNewGame && state.currentPlayerId === 'p1'
            }
            onConfirmNewGame={controller.confirmNewGame}
            onCancelNewGame={controller.cancelNewGame}
            onDispatch={controller.dispatch}
            onInspectTile={controller.inspectTile}
            onRollDiceRequest={controller.requestRollDice}
            onRollUtilityCardRequest={controller.requestUtilityCardRoll}
            onJailRollRequest={controller.requestJailRoll}
          />
        </div>
      </section>

      <section className="board-slot" aria-label="Khu vực bàn cờ">
        <Board
          state={state}
          tiles={BOARD_TILES}
          displayPositions={controller.displayPositions}
          displayInJail={controller.displayInJail}
          jailFlightPlayerId={controller.jailFlightPlayerId}
          boardPopups={controller.boardPopups}
          isDiceRolling={controller.isDiceRolling}
          canRollDice={controller.canRollDice}
          dicePrompt={controller.dicePrompt}
          onRollDice={controller.handleCenterDiceRoll}
          onSelectTile={controller.inspectTile}
          soundEnabled={controller.soundEnabled}
          isFullscreen={controller.isFullscreen}
          onToggleSound={controller.toggleSound}
          onToggleFullscreen={controller.toggleFullscreen}
          onRequestNewGame={controller.requestNewGame}
        />
      </section>

      <section className="player-slot player-slot--p2" aria-label="Bảng điều khiển người chơi 2">
        <div className="player-stage">
          <PlayerPanel
            playerId="p2"
            state={state}
            displayCash={controller.displayCash.p2}
            displayInJail={controller.displayInJail.p2}
            isAnimatingMove={controller.isAnimatingMove}
            isDiceRolling={controller.isDiceRolling}
            floatingCashEvents={controller.floatingCashEventsByPlayer.p2}
            showConfirmNewGame={
              controller.showConfirmNewGame && state.currentPlayerId === 'p2'
            }
            onConfirmNewGame={controller.confirmNewGame}
            onCancelNewGame={controller.cancelNewGame}
            onDispatch={controller.dispatch}
            onInspectTile={controller.inspectTile}
            onRollDiceRequest={controller.requestRollDice}
            onRollUtilityCardRequest={controller.requestUtilityCardRoll}
            onJailRollRequest={controller.requestJailRoll}
          />
        </div>
      </section>

      {inspectedTile && (
        <TitleDeedModal
          tile={inspectedTile}
          ownership={inspectedOwnership}
          ownerName={inspectedOwner?.name ?? null}
          ownerColor={inspectedOwner?.color ?? null}
          hasMonopoly={inspectedHasMonopoly}
          activePlayerId={state.currentPlayerId}
          onClose={controller.closeInspectedTile}
        />
      )}

      {isGameOver && (
        <VictoryScreen
          winner={state.players[winnerId]}
          loser={state.players[loserId]}
          turnCount={state.turn}
          winnerNetWorth={computeNetWorth(state, winnerId)}
          loserNetWorth={computeNetWorth(state, loserId)}
          winnerPropertyCount={getOwnedTileIds(state, winnerId).length}
          loserPropertyCount={getOwnedTileIds(state, loserId).length}
          onNewGame={controller.confirmNewGame}
        />
      )}
    </main>
  );
}
