// Rules for the "Order Your Goodies" pop-up, kept apart from the page so they can be tested.

export const ORDER_STEPS = ['Your details', 'Your goodies', 'Downpayment'];

// The earliest date a customer can request is this many days after today.
export const LEAD_DAYS = 3;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Names of the fields in Step 1 that need fixing. Email is optional, but if given it must look right.
export function detailsErrors({ first = '', last = '', email = '', phone = '' }) {
  const bad = [];
  if (!first.trim()) bad.push('first');
  if (!last.trim()) bad.push('last');
  if (email.trim() && !EMAIL_RE.test(email.trim())) bad.push('email');
  if (phone.replace(/\D/g, '').length < 7) bad.push('phone');
  return bad;
}

// The order email the customer sends. Money values arrive already formatted (e.g. "₱500").
export function orderSummaryLines({ first, last, email, phone, items, date, handover, notes, total, paid, payMethod, balance, balanceMethod }) {
  return [
    `Name: ${first} ${last}`, `Email: ${email || 'Not given'}`, `Phone: ${phone}`, '',
    'Goodies:', ...items, `Requested date: ${date}`,
    `Pick up or delivery: ${handover === 'Delivery' ? 'Delivery (delivery fee to be added)' : handover}`, '',
    `Notes (requests or allergens): ${notes || 'None'}`, '',
    `Order total: ${total}`, `Downpayment paid: ${paid}`, `Payment method: ${payMethod}`, `Remaining balance: ${balance}${balanceMethod ? ` (${balanceMethod})` : ''}`,
  ];
}

// Share of the order total the customer pays upfront. Change it here and the whole site follows.
export const DOWNPAYMENT_RATE = 0.5;
export const minDownpayment = total => Math.ceil(total * DOWNPAYMENT_RATE);

// The number shown partway through the "rolling" total: eases out from `from` to `to`.
// progress runs 0 → 1; the result is always a whole peso.
export function rollValue(from, to, progress) {
  const t = Math.min(1, Math.max(0, progress));
  const eased = 1 - Math.pow(1 - t, 3);
  return Math.round(from + (to - from) * eased);
}
