import { algorithmById } from './algorithms.js';

const PAGES = ['home', 'atlas', 'sort', 'compare', 'quiz'];

/** "#/sort/merge/nearly" becomes { page: 'sort', args: ['merge', 'nearly'] }. */
export function parseRoute(hash, fallbackSort = 'quickHoare') {
  let path = String(hash).replace(/^#\/?/, '');
  try {
    path = decodeURIComponent(path);
  } catch {
    path = '';
  }
  const [page = '', ...args] = path.split('/').filter(Boolean);
  if (!page) return { page: 'home', args: [] };
  if (!PAGES.includes(page)) return { page: 'home', args: [], unknown: true };
  if (page === 'sort') {
    if (!args.length) return { page, args: [fallbackSort] };
    if (!Object.hasOwn(algorithmById, args[0])) return { page: 'atlas', args: [], unknown: true };
  }
  return { page, args };
}
