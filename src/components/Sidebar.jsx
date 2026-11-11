const NAV_ITEMS = ['Player Lookup', 'Leaderboard', 'Correlation Explorer'];

function Sidebar({ activePage, onNavigate, isOpen, onClose }) {
  function handleNavigate(page) {
    onNavigate?.(page);
    onClose?.();
  }

  return (
    <aside
      className={`absolute inset-x-0 top-14 z-20 flex-col gap-1 bg-[#1a1a2e] p-4 shadow-lg md:static md:z-auto md:flex md:w-56 md:shrink-0 md:shadow-none ${
        isOpen ? 'flex' : 'hidden'
      }`}
    >
      <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
        Analytics
      </p>
      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map((page) => {
          const isActive = page === activePage;
          return (
            <button
              key={page}
              type="button"
              onClick={() => handleNavigate(page)}
              className={`rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-nba-blue text-white'
                  : 'text-gray-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {page}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

export default Sidebar;
