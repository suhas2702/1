export const SLOTS = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'];

export function isValidDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function validateReading({ date, slot, value }, timezoneOffset = 0) {
  if (value === undefined || value === null || value === '') return 'Please enter a glucose value.';
  const number = Number(value);
  if (!Number.isInteger(number) || number < 40 || number > 600) return 'Value must be between 40 and 600 mg/dl.';
  if (!isValidDate(date)) return 'Please enter a valid date.';
  const offset = Number(timezoneOffset);
  const safeOffset = Number.isInteger(offset) && Math.abs(offset) <= 840 ? offset : 0;
  const localToday = new Date(Date.now() - safeOffset * 60_000).toISOString().slice(0, 10);
  if (date > localToday) return 'Date cannot be in the future.';
  if (!SLOTS.includes(slot)) return 'Please select a valid time slot.';
  return null;
}

export function reportRange(type, selected) {
  const date = new Date(`${selected}T00:00:00Z`);
  if (type === 'daily') return { start: selected, end: selected };
  if (type === 'mtd') return { start: `${selected.slice(0, 7)}-01`, end: selected };
  if (type === 'monthly') {
    const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 1, 1));
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 0));
    return { start: first.toISOString().slice(0, 10), end: last.toISOString().slice(0, 10) };
  }
  return null;
}
