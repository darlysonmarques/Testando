import { GamesErrorBoundary, GamesHubModal } from '../../games/GamesHub.jsx';

/** Abertura do hub de jogos. */
export default function GamesModal({ ctx }) {
  const {
    activeGame,
    gamesOpen,
    nightMode,
    setActiveGame,
    setGamesOpen
  } = ctx;

  return (
    <>
      {gamesOpen && (
        <GamesErrorBoundary nightMode={nightMode} onClose={() => { setActiveGame(null); setGamesOpen(false); }}>
          <GamesHubModal
            activeGame={activeGame}
            onSelectGame={setActiveGame}
            onClose={() => { setActiveGame(null); setGamesOpen(false); }}
            nightMode={nightMode}
          />
        </GamesErrorBoundary>
      )}
    </>
  );
}
