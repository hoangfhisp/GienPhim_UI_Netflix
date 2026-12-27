const PROGRESS_KEY = 'gienphim_playback_progress';
const MAX_PROGRESS_RECORDS = 200;

export const PROGRESS_SAVE_INTERVAL_MS = 4000;

function getProgressKey(movieSlug, epSlug, fallbackUrl) {
  return movieSlug && epSlug ? `${movieSlug}_${epSlug}` : fallbackUrl;
}

function readProgressMap() {
  const dataStr = localStorage.getItem(PROGRESS_KEY);
  if (!dataStr) return {};
  try {
    const parsed = JSON.parse(dataStr);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

// Retrieve saved playback position in seconds
export function getSavedProgress(movieSlug, epSlug, fallbackUrl) {
  try {
    const data = readProgressMap();
    const key = getProgressKey(movieSlug, epSlug, fallbackUrl);
    return Number(data[key]?.time) || 0;
  } catch {
    return 0;
  }
}

// Persist playback progress (LRU cache capped at MAX_PROGRESS_RECORDS entries)
export function saveProgress(movieSlug, epSlug, fallbackUrl, time) {
  try {
    const data = readProgressMap();
    const key = getProgressKey(movieSlug, epSlug, fallbackUrl);
    data[key] = {
      time,
      updatedAt: Date.now(),
    };

    const keys = Object.keys(data);
    if (keys.length > MAX_PROGRESS_RECORDS) {
      const sortedKeys = keys.sort(
        (a, b) => (data[a]?.updatedAt || 0) - (data[b]?.updatedAt || 0)
      );
      while (sortedKeys.length > MAX_PROGRESS_RECORDS) {
        const oldestKey = sortedKeys.shift();
        delete data[oldestKey];
      }
    }

    localStorage.setItem(PROGRESS_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save progress in localStorage', err);
  }
}

// Clear saved playback progress when an episode finishes
export function removeProgress(movieSlug, epSlug, fallbackUrl) {
  try {
    const data = readProgressMap();
    const key = getProgressKey(movieSlug, epSlug, fallbackUrl);
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      delete data[key];
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(data));
    }
  } catch { /* ignore */ }
}
