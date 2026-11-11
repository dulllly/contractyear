import { useMemo, useState } from 'react';

const MIN_QUERY_LENGTH = 2;
const MAX_RESULTS = 8;

function SearchBar({ players, onSelect }) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (trimmed.length < MIN_QUERY_LENGTH) return [];

    return (players ?? [])
      .filter((player) => player.fullName?.toLowerCase().includes(trimmed))
      .slice(0, MAX_RESULTS);
  }, [players, query]);

  const showDropdown = isOpen && results.length > 0;

  function handleChange(event) {
    setQuery(event.target.value);
    setIsOpen(true);
  }

  function handleSelect(player) {
    setQuery(player.fullName);
    setIsOpen(false);
    onSelect?.(player);
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      setIsOpen(false);
    }
  }

  return (
    <div className="relative w-full max-w-md">
      <input
        type="text"
        value={query}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={() => setIsOpen(true)}
        placeholder="Search for a player..."
        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 shadow-sm outline-none placeholder:text-gray-400 focus:border-nba-blue focus:ring-1 focus:ring-nba-blue"
      />

      {showDropdown && (
        <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
          {results.map((player) => (
            <li key={player.id}>
              <button
                type="button"
                onClick={() => handleSelect(player)}
                className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left transition-colors hover:bg-gray-50"
              >
                <span className="truncate text-sm font-medium text-gray-900">
                  {player.fullName}
                </span>
                <span className="shrink-0 text-xs text-gray-500">
                  {player.team} · {player.position}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default SearchBar;
