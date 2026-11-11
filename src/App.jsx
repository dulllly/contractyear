import { useEffect, useState } from 'react';
import Navbar from './components/layout/Navbar';
import Sidebar from './components/Sidebar';
import LoadingScreen from './components/LoadingScreen';
import PlayerLookupPage from './pages/PlayerLookupPage';
import LeaderboardPage from './pages/LeaderboardPage';
import CorrelationPage from './pages/CorrelationPage';
import { useRosterCache } from './hooks/useRosterCache';

const PAGES = {
  'Player Lookup': PlayerLookupPage,
  Leaderboard: LeaderboardPage,
  'Correlation Explorer': CorrelationPage,
};

// Fades the active page in on every switch using a real CSS transition:
// the wrapper mounts at opacity-0, then flips to opacity-100 next frame.
function PageTransition({ pageKey, children }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(false);
    const frame = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(frame);
  }, [pageKey]);

  return (
    <div className={`transition-opacity duration-300 ease-in ${visible ? 'opacity-100' : 'opacity-0'}`}>
      {children}
    </div>
  );
}

function App() {
  const [activePage, setActivePage] = useState('Player Lookup');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { players, loading, error } = useRosterCache();

  const ActivePageComponent = PAGES[activePage] ?? PlayerLookupPage;

  function handleNavigate(page) {
    setActivePage(page);
    setIsMenuOpen(false);
  }

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <div className="flex h-screen flex-col bg-gray-50">
      <Navbar onMenuClick={() => setIsMenuOpen((open) => !open)} isMenuOpen={isMenuOpen} />
      <div className="relative flex flex-1 overflow-hidden">
        <Sidebar
          activePage={activePage}
          onNavigate={handleNavigate}
          isOpen={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
        />
        {isMenuOpen && (
          <div
            className="absolute inset-0 z-10 bg-black/30 md:hidden"
            onClick={() => setIsMenuOpen(false)}
            aria-hidden="true"
          />
        )}
        <main className="flex-1 overflow-auto p-6">
          <PageTransition pageKey={activePage}>
            <ActivePageComponent players={players} rosterError={error} />
          </PageTransition>
        </main>
      </div>
    </div>
  );
}

export default App;
