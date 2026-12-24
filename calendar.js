// Date rules for the order form's calendar. Dates are plain "YYYY-MM-DD" strings.
// No DOM access here, so the tests can import this file in Node.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const pad = n => String(n).padStart(2, '0');

// Today's date where the customer is (not UTC, which is a day behind in the Philippines before 8 am)
export const isoDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const parse = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const fromUTC = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

export const addDays = (iso, n) => { const d = parse(iso); d.setUTCDate(d.getUTCDate() + n); return fromUTC(d); };

// "2027-01-03" → "Sun, 3 Jan 2027"
export function formatDate(iso) {
  if (!iso) return '';
  const d = parse(iso);
  return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

// The weeks shown for one month (month is 0-11), Sunday first, padded with days from the months either side.
export function monthGrid(year, month, { min = '', selected = '', today = '' } = {}) {
  const first = new Date(Date.UTC(year, month, 1));
  const start = addDays(fromUTC(first), -first.getUTCDay());
  const weeks = [];
  for (let day = start; ; ) {
    const week = [];
    for (let i = 0; i < 7; i++, day = addDays(day, 1)) {
      const d = parse(day);
      week.push({ iso: day, day: d.getUTCDate(), outside: d.getUTCMonth() !== month,
        disabled: !!min && day < min, selected: day === selected, today: day === today });
    }
    weeks.push(week);
    if (parse(day).getUTCMonth() !== month) break;
  }
  return weeks;
}
