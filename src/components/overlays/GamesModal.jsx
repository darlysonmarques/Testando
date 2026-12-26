import { GamesErrorBoundary, GamesHubModal } from '../../games/GamesHub.jsx';

/** Abertura do hub de jogos. */
export default function GamesModal({ ctx }) {
  const {
    activeGame,
    gamesOpen,
    setActiveGame,
    setGamesOpen
  } = ctx;

  return (
    <>
      {gamesOpen && (
        <GamesErrorBoundary onClose={() => { setActiveGame(null); setGamesOpen(false); }}>
          <GamesHubModal
            activeGame={activeGame}
            onSelectGame={setActiveGame}
            onClose={() => { setActiveGame(null); setGamesOpen(false); }}
          />
        </GamesErrorBoundary>
      )}
    </>
  );
}
