import { useEffect, useState } from 'react';
import { preloadAllRosters } from '../data/espnApi';
import { saveToCache, loadFromCache } from '../data/cache';

const CACHE_KEY = 'contractyear_rosters';
const MAX_AGE_HOURS = 24;

export function useRosterCache() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const cached = loadFromCache(CACHE_KEY, MAX_AGE_HOURS);
        if (cached) {
          if (!cancelled) setPlayers(cached);
          return;
        }

        const freshPlayers = await preloadAllRosters();
        saveToCache(CACHE_KEY, freshPlayers);

        if (!cancelled) setPlayers(freshPlayers);
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  return { players, loading, error };
}

export default useRosterCache;
