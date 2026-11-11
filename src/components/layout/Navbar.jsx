function Navbar({ onMenuClick, isMenuOpen }) {
  return (
    <header className="relative flex h-14 items-center gap-3 bg-nba-blue px-6 shadow-md">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Toggle navigation menu"
        aria-expanded={isMenuOpen}
        className="-ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/10 md:hidden"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
          {isMenuOpen ? (
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          )}
        </svg>
      </button>
      <h1 className="text-xl font-bold tracking-wide text-white">
        ContractYear
      </h1>
    </header>
  );
}

export default Navbar;
