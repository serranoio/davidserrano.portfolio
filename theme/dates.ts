// Calendar dates as this site writes them. Pure, so build code and browser code share it.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-11-25T10:00:00-05:00" → "Nov 25, 2026", using the date as written, never the reader's timezone. */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

/** A frontmatter date, "11/28/2024" or "11/28/24" → "2024-11-28"; anything else is no date. */
export function isoFromFrontmatterDate(written: string | undefined): string | undefined {
  const match = written?.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
  if (!match) return undefined;
  const [, month, day, year] = match;
  return `${year.length === 2 ? `20${year}` : year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

/** The one way a post writes its date: "MM/DD/YYYY", zero-padded, four-digit year. */
export const FRONTMATTER_DATE_FORMAT = 'MM/DD/YYYY';

/** True only for a real calendar date written exactly as FRONTMATTER_DATE_FORMAT. */
export function isStandardFrontmatterDate(written: string): boolean {
  const match = written.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return false;
  const [month, day, year] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
