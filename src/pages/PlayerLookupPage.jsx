import { useState } from 'react';
import SearchBar from '../components/SearchBar';
import PlayerCard from '../components/PlayerCard';
import CareerStatsChart from '../components/CareerStatsChart';

function PlayerLookupPage({ players = [], rosterError = null }) {
  const [selectedPlayer, setSelectedPlayer] = useState(null);

  return (
    <div className="mx-auto max-w-3xl">
      {rosterError && (
        <p className="mb-4 text-sm text-nba-red">
          Failed to load roster: {rosterError.message}
        </p>
      )}

      <SearchBar players={players} onSelect={setSelectedPlayer} />

      <div className="mt-6">
        {selectedPlayer ? (
          <div className="flex flex-col gap-6">
            <PlayerCard player={selectedPlayer} />
            <CareerStatsChart espnId={selectedPlayer.id} />
          </div>
        ) : (
          <p className="mt-16 text-center text-gray-400">
            Search for any NBA player to see their contract year performance
          </p>
        )}
      </div>
    </div>
  );
}

export default PlayerLookupPage;
