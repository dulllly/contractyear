const PREFIX = 'contractyear_';

export function saveToCache(key, data) {
  try {
    const payload = JSON.stringify({ timestamp: Date.now(), data });
    localStorage.setItem(key, payload);
  } catch (error) {
    console.error(`saveToCache(${key}) failed:`, error.message);
  }
}

export function loadFromCache(key, maxAgeHours) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;

    const { timestamp, data } = JSON.parse(raw);
    const ageHours = (Date.now() - timestamp) / (1000 * 60 * 60);
    if (ageHours > maxAgeHours) return null;

    return data;
  } catch (error) {
    console.error(`loadFromCache(${key}) failed:`, error.message);
    return null;
  }
}

export function clearCache() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  } catch (error) {
    console.error('clearCache failed:', error.message);
  }
}
