import { QUIZ_POOL } from './quiz.js';

const KEY = 'sortlab:quiz';

/** "2026-12-24" where the reader is. */
export const dayKey = (date = new Date()) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
const dayBefore = (key) => {
  const [year, month, day] = key.split('-').map(Number);
  return dayKey(new Date(year, month - 1, day - 1));
};

const count = (value) => (Number.isInteger(value) && value > 0 ? value : 0);

/** Repairs whatever was stored: the endless record, today's marks, days in a row, sorts recognised. */
export function readLog(saved) {
  const { best, day, marks, days, known } = saved && typeof saved === 'object' ? saved : {};
  const played = /^\d{4}-\d\d-\d\d$/.test(day) && Array.isArray(marks) && marks.length > 0;
  return {
    best: count(best),
    day: played ? day : '',
    marks: played ? marks.map(Boolean) : [],
    days: played ? count(days) : 0,
    known: QUIZ_POOL.filter((id) => Array.isArray(known) && known.includes(id)),
  };
}

/** Only the first try of a day counts. */
export function withDaily(log, day, marks) {
  if (log.day === day) return log;
  return { ...log, day, marks, days: log.day === dayBefore(day) ? log.days + 1 : 1 };
}

/** Days in a row, as of `day`: a missed day ends the run even before the next game. */
export const daysInRow = (log, day) =>
  log.day === day || log.day === dayBefore(day) ? log.days : 0;

export function loadLog() {
  try {
    return readLog(JSON.parse(localStorage.getItem(KEY) || '{}'));
  } catch {
    return readLog({});
  }
}

export function saveLog(log) {
  try {
    localStorage.setItem(KEY, JSON.stringify(log));
  } catch {
    /* private browsing */
  }
}
