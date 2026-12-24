// Server-side check of an order sent by the "Order Your Goodies" pop-up (used by api/order.js).
// It never trusts the page: prices come from goodies.js, and every field is checked again.
// No DOM and no secrets here, so it can be tested in Node.

import { GOODIES } from './goodies.js';
import { detailsErrors, minDownpayment, LEAD_DAYS } from './order-logic.js';
import { addDays } from './calendar.js';

export const MAX_QTY = 99;
export const MAX_NOTES = 1000;
export const PAY_METHODS = ['GCash', 'Maya', 'Bank Transfer', 'Others'];
export const HANDOVERS = ['Pick up', 'Delivery'];

// How the remaining balance is paid. Cash is for pick-up only: the bakery doesn't deliver itself.
export const BALANCE = { transfer: 'Bank transfer (InstaPay QR)', cash: 'Cash on pick-up' };
export const balanceChoices = handover => (handover === 'Delivery' ? ['transfer'] : ['transfer', 'cash']);

const PH_OFFSET_MS = 8 * 60 * 60 * 1000; // Philippine time is UTC+8, all year
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

// Today's date in the Philippines as YYYY-MM-DD, whatever the server's own time zone.
export const phToday = (now = new Date()) => new Date(now.getTime() + PH_OFFSET_MS).toISOString().slice(0, 10);

// A short reference for the baker and the customer, e.g. CC-261226-4821.
export function orderNumber(now = new Date(), rand = Math.random) {
  const ymd = phToday(now).slice(2).replaceAll('-', '');
  const n = Math.min(9999, Math.floor(rand() * 10000));
  return `CC-${ymd}-${String(n).padStart(4, '0')}`;
}

// items: { goodieId: quantity }. Unknown ids and zero quantities are left out.
export function priceOrder(items, goodies = GOODIES) {
  const lines = [];
  for (const g of goodies) {
    const qty = items?.[g.id];
    if (Number.isInteger(qty) && qty > 0) lines.push({ id: g.id, name: g.name, qty, price: g.price, total: qty * g.price });
  }
  return { lines, subtotal: lines.reduce((s, l) => s + l.total, 0) };
}

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function itemsOk(items) {
  if (!items || typeof items !== 'object' || Array.isArray(items)) return false;
  const ids = new Set(GOODIES.map(g => g.id));
  const entries = Object.entries(items).filter(([, q]) => q !== 0);
  if (!entries.length) return false;
  return entries.every(([id, q]) => ids.has(id) && Number.isInteger(q) && q > 0 && q <= MAX_QTY);
}

// Returns { ok: true, order } or { ok: false, errors: [field names], spam?: true }.
export function checkOrder(body, { now = new Date(), rand = Math.random } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { ok: false, errors: ['body'] };
  if (str(body.website, 200)) return { ok: false, errors: [], spam: true }; // hidden trap field: people never fill it

  const first = str(body.first, 60), last = str(body.last, 60), email = str(body.email, 120), phone = str(body.phone, 30);
  const errors = detailsErrors({ first, last, email, phone });

  if (!itemsOk(body.items)) errors.push('items');
  const handover = HANDOVERS.includes(body.handover) ? body.handover : '';
  if (!handover) errors.push('handover');

  const date = typeof body.date === 'string' && ISO_RE.test(body.date) ? body.date : '';
  if (!date || date < addDays(phToday(now), LEAD_DAYS)) errors.push('date');

  const notesRaw = typeof body.notes === 'string' ? body.notes.trim() : '';
  if (notesRaw.length > MAX_NOTES) errors.push('notes');

  const payMethod = PAY_METHODS.includes(body.payMethod) ? body.payMethod : '';
  if (!payMethod) errors.push('payMethod');

  const { lines, subtotal } = errors.includes('items') ? { lines: [], subtotal: 0 } : priceOrder(body.items);
  const paid = typeof body.paid === 'number' ? body.paid : Number(body.paid);
  const paidOk = Number.isFinite(paid) && Number.isInteger(paid) && subtotal > 0 && paid >= minDownpayment(subtotal) && paid <= subtotal;
  if (!errors.includes('items') && !paidOk) errors.push('paid');

  const balance = paidOk ? subtotal - paid : 0;
  let balanceMethod = null;
  if (paidOk && balance > 0) {
    const key = body.balanceMethod;
    if (handover && balanceChoices(handover).includes(key)) balanceMethod = BALANCE[key];
    else errors.push('balanceMethod');
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    order: {
      number: orderNumber(now, rand), placedOn: phToday(now),
      first, last, email, phone, handover, delivery: handover === 'Delivery', date,
      notes: notesRaw, lines, subtotal, paid, payMethod, balance, balanceMethod,
    },
  };
}
