import { NOTES } from './notes.js';

/** The one-line idea and a remark for every sort. */
export const algorithmDescriptions = Object.fromEntries(
  Object.entries(NOTES).map(([id, [summary, detail]]) => [id, { summary, detail }]),
);
