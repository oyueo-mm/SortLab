import { algorithmById } from './algorithms.js';
import { patterns } from './data.js';
import { IMAGE_MODES, IMAGE_THEMES, imageCountFor } from './image-sort.js';
import { LIBRARY_DEFAULT_SPEED, LIBRARY_SPEEDS } from './library.js';
import { PALETTE_LABELS } from './palette.js';

const KEY = 'sortlab:prefs';
export const STYLES = ['bars', 'dots', 'circle', 'image'];

const defaults = {
  algo: 'quickHoare',
  pattern: 'random',
  count: 24,
  speed: 22,
  compareCount: 40,
  compareSpeed: 58,
  pictureSpeed: 70,
  style: 'bars',
  palette: 'rainbow',
  imageMode: 'strips',
  imageCount: 512,
  imageTheme: 'greatwave',
  soundOn: true,
  volume: 70,
  soundStyle: 'retro',
  librarySpeed: LIBRARY_DEFAULT_SPEED,
  librarySortMode: 'learning',
  libraryView: 'motion',
  compareIds: ['bubble', 'quickHoare', 'merge', 'heap'],
  settingsOpen: false,
  edition: 3,
};

const within = (value, low, high, fallback) =>
  Number.isFinite(Number(value))
    ? Math.max(low, Math.min(high, Math.round(Number(value))))
    : fallback;
const oneOf = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);

/** Repairs whatever was saved by older versions into something this one can use. */
export function readPrefs(saved) {
  const kept = saved && typeof saved === 'object' ? { ...saved } : {};
  // Values that were only the old defaults, saved along with everything else.
  if (kept.edition !== defaults.edition) {
    if (kept.count === 100) delete kept.count;
    if (kept.speed === 96) delete kept.speed;
    delete kept.libraryView;
    delete kept.settingsOpen;
  }
  const p = { ...defaults, ...kept, edition: defaults.edition };
  p.algo = algorithmById[p.algo] ? p.algo : defaults.algo;
  p.pattern = oneOf(
    p.pattern,
    patterns.map((x) => x.id),
    defaults.pattern,
  );
  p.count = within(p.count, 5, 10000, defaults.count);
  p.speed = within(p.speed, 1, 200, defaults.speed);
  p.compareCount = within(p.compareCount, 5, 10000, defaults.compareCount);
  p.compareSpeed = within(p.compareSpeed, 1, 200, defaults.compareSpeed);
  p.pictureSpeed = within(p.pictureSpeed, 1, 200, defaults.pictureSpeed);
  p.volume = within(p.volume, 0, 100, defaults.volume);
  p.style = oneOf(p.style, STYLES, defaults.style);
  p.palette = oneOf(p.palette, Object.keys(PALETTE_LABELS), defaults.palette);
  if (p.imageMode === 'pixels') p.imageMode = 'tiles'; // removed mode, closest surviving one
  p.imageMode = oneOf(p.imageMode, Object.keys(IMAGE_MODES), defaults.imageMode);
  // An uploaded picture is never stored, so it cannot be restored either.
  p.imageTheme = oneOf(p.imageTheme, Object.keys(IMAGE_THEMES), defaults.imageTheme);
  p.imageCount = imageCountFor(p.imageMode, p.imageCount || 128);
  p.librarySpeed = oneOf(Number(p.librarySpeed), LIBRARY_SPEEDS, LIBRARY_DEFAULT_SPEED);
  p.librarySortMode = oneOf(p.librarySortMode, ['learning', 'name', 'complexity'], 'learning');
  p.libraryView = oneOf(p.libraryView, ['weave', 'motion'], 'motion');
  p.compareIds = validCompareIds(p.compareIds) || defaults.compareIds;
  return p;
}

export function validCompareIds(ids) {
  const usable = Array.isArray(ids)
    ? ids.filter((id) => algorithmById[id] && algorithmById[id].category !== '패러디')
    : [];
  return usable.length === 4 ? usable : null;
}

function load() {
  try {
    return readPrefs(JSON.parse(localStorage.getItem(KEY) || '{}'));
  } catch {
    return readPrefs({});
  }
}

export const prefs = load();

export function save() {
  try {
    const known = Object.fromEntries(Object.keys(defaults).map((key) => [key, prefs[key]]));
    localStorage.setItem(KEY, JSON.stringify(known));
  } catch {
    /* private browsing */
  }
}
