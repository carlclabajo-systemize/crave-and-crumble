// The order emails: the customer's invoice and the baker's copy. Copies the bakery's paper invoice.
// Email apps are fussy, so this uses plain tables and inline styles. No DOM, so it can be tested in Node.

import { formatDate } from './calendar.js';

export const SITE_URL = 'https://thecraveandcrumble.com';
export const EMAIL_IMAGES = { header: 'assets/email/header.jpg' }; // the top of the bakery's own paper invoice
export const BAKERY = {
  email: 'thecraveandcrumble@gmail.com',
  phone: '0927 408 3196', phoneLink: 'tel:+639274083196',
  facebook: 'https://www.facebook.com/thecraveandcrumble/', facebookLabel: '/thecraveandcrumble',
  site: 'thecraveandcrumble.com',
};

export const peso = n => '₱' + Math.round(n).toLocaleString('en-PH');
export const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const C = { page: '#FCE9EC', paper: '#FFFFFF', cream: '#FEF3F0', rose: '#C96A73', mauve: '#A64D61', blush: '#F2B6BE', ink: '#4A2A31', soft: '#7A5560', line: '#F6DADF' };
const SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif";
const SANS = "Poppins, 'Helvetica Neue', Helvetica, Arial, sans-serif";

const fullName = o => `${o.first} ${o.last}`.trim();
const paidHow = o => `${o.payMethod}, InstaPay QR`;

export function emailSubject(o, { forBaker = false } = {}) {
  return forBaker
    ? `New order request - ${fullName(o)} - ${formatDate(o.date)} (${o.number})`
    : `Your Crave & Crumble order request (${o.number})`;
}

// One label/value pair in the customer details block.
const detail = (label, value) => `
  <td valign="top" width="50%" style="padding:0 8px 14px 0;font-family:${SANS};">
    <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:${C.rose};font-weight:600;">${label}</div>
    <div style="font-size:15px;color:${C.ink};padding-top:3px;">${value}</div>
  </td>`;

const sumRow = (label, value, { strong = false, note = '' } = {}) => `
  <tr>
    <td style="padding:6px 0;font-family:${SANS};font-size:${strong ? 16 : 14}px;color:${strong ? C.ink : C.soft};${strong ? 'font-weight:600;' : ''}">${label}${note ? `<div style="font-size:12px;color:${C.soft};font-weight:400;">${note}</div>` : ''}</td>
    <td align="right" valign="top" style="padding:6px 0;font-family:${strong ? SERIF : SANS};font-size:${strong ? 22 : 14}px;color:${strong ? C.mauve : C.ink};font-weight:${strong ? 700 : 500};white-space:nowrap;">${value}</td>
  </tr>`;

function notesBox(o, title) {
  if (!o.notes) return '';
  return `
  <tr><td class="px" style="padding:0 32px 22px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.cream};border:1px dashed ${C.blush};border-radius:14px;">
      <tr><td style="padding:14px 18px;font-family:${SANS};">
        <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:${C.rose};font-weight:600;">${title}</div>
        <div style="font-size:14px;color:${C.ink};padding-top:4px;white-space:pre-wrap;">${escapeHtml(o.notes)}</div>
      </td></tr>
    </table>
  </td></tr>`;
}

export function invoiceHtml(o, { forBaker = false } = {}) {
  const img = key => `${SITE_URL}/${EMAIL_IMAGES[key]}`;
  const name = escapeHtml(fullName(o));
  const preheader = forBaker
    ? `${fullName(o)} ordered ${o.lines.length} goodie${o.lines.length === 1 ? '' : 's'} for ${formatDate(o.date)}.`
    : `Thank you, ${o.first}! Here's your invoice. We'll check your payment and confirm soon.`;

  const items = o.lines.map(l => `
    <tr>
      <td style="padding:11px 0;border-bottom:1px solid ${C.line};font-family:${SANS};font-size:14px;color:${C.ink};">${escapeHtml(l.name)}</td>
      <td align="center" style="padding:11px 4px;border-bottom:1px solid ${C.line};font-family:${SANS};font-size:14px;color:${C.ink};">${l.qty}</td>
      <td align="right" style="padding:11px 4px;border-bottom:1px solid ${C.line};font-family:${SANS};font-size:14px;color:${C.soft};white-space:nowrap;">${peso(l.price)}</td>
      <td align="right" style="padding:11px 0;border-bottom:1px solid ${C.line};font-family:${SANS};font-size:14px;color:${C.ink};font-weight:500;white-space:nowrap;">${peso(l.total)}</td>
    </tr>`).join('');

  const bakerBanner = !forBaker ? '' : `
  <tr><td style="background:${C.rose};padding:14px 32px;font-family:${SANS};color:#fff;font-size:14px;">
    <b style="font-size:16px;">New order request</b><br>
    ${o.email ? `Reply to this email to reach ${name} at ${escapeHtml(o.email)}.` : `No email given. Contact ${name} on ${escapeHtml(o.phone)}.`}
    Check the payment, then confirm with the customer.
  </td></tr>`;

  const greeting = forBaker ? '' : `
  <tr><td class="px" style="padding:26px 32px 6px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.ink};">
    Hi ${escapeHtml(o.first)},<br>
    Thank you for your order request! Here's your invoice. We'll check your downpayment and confirm your order soon by text or email.
  </td></tr>`;

  const footCell = (label, href, text) => `
        <td class="stack" width="50%" valign="top" style="padding:6px 8px;font-family:${SANS};">
          <div style="font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:#FCE9EC;">${label}</div>
          <a href="${href}" style="font-size:14px;color:#fff;text-decoration:none;word-break:break-word;">${text}</a>
        </td>`;
  const footLink = (href, text) => `<a href="${href}" style="color:${C.mauve};text-decoration:none;">${text}</a>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${escapeHtml(emailSubject(o, { forBaker }))}</title>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;1,700&family=Poppins:wght@400;500;600&display=swap" rel="stylesheet">
<style>
  @media (max-width: 480px) {
    .px { padding-left: 20px !important; padding-right: 20px !important; }
    .stack { display: block !important; width: 100% !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page};">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${C.paper};border-radius:26px;overflow:hidden;border:1px solid ${C.blush};">

  <!-- Header: the top of the bakery's own paper invoice, used as is -->
  <tr><td style="background:#FDE3E7;padding:0;font-size:0;line-height:0;">
    <img src="${img('header')}" width="600" alt="The Crave &amp; Crumble - Baked Goodies - Every Crave, Worth Every Crumb." style="display:block;width:100%;max-width:600px;height:auto;border:0;">
  </td></tr>
  ${bakerBanner}
  ${greeting}

  <!-- Invoice title, number and status -->
  <tr><td class="px" style="padding:22px 32px 18px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td class="stack" valign="middle" style="font-family:${SERIF};font-size:30px;font-weight:700;color:${C.ink};">Invoice
          <div style="font-family:${SANS};font-size:13px;font-weight:400;color:${C.soft};padding-top:2px;">Order no. <b style="color:${C.ink};">${escapeHtml(o.number)}</b></div>
        </td>
        <td class="stack" valign="middle" align="right" style="padding-top:8px;">
          <span style="display:inline-block;background:${C.page};border:1px solid ${C.blush};border-radius:999px;padding:7px 14px;font-family:${SANS};font-size:12px;font-weight:600;color:${C.mauve};white-space:nowrap;">&#9679; Request received &middot; we'll confirm soon</span>
        </td>
      </tr>
    </table>
  </td></tr>
  ${forBaker ? notesBox(o, 'Notes, requests or allergens') : ''}

  <!-- Customer details -->
  <tr><td class="px" style="padding:4px 32px 8px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${C.line};padding-top:16px;">
      <tr>${detail('Customer name', name)}${detail('Contact number', `<a href="tel:${escapeHtml(o.phone.replace(/[^\d+]/g, ''))}" style="color:${C.ink};text-decoration:none;">${escapeHtml(o.phone)}</a>`)}</tr>
      <tr>${detail('Order date', formatDate(o.placedOn))}${detail('Pick up / Delivery', escapeHtml(o.handover))}</tr>
      <tr>${detail(o.delivery ? 'Requested delivery date' : 'Requested pick-up date', formatDate(o.date))}${detail('Email', o.email ? escapeHtml(o.email) : (forBaker ? 'No email given' : '-'))}</tr>
    </table>
  </td></tr>

  <!-- Items -->
  <tr><td class="px" style="padding:6px 32px 4px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <th align="left" style="padding:10px 0;border-bottom:2px solid ${C.blush};font-family:${SANS};font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:${C.rose};">Item</th>
        <th align="center" style="padding:10px 4px;border-bottom:2px solid ${C.blush};font-family:${SANS};font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:${C.rose};">Qty</th>
        <th align="right" style="padding:10px 4px;border-bottom:2px solid ${C.blush};font-family:${SANS};font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:${C.rose};">Price</th>
        <th align="right" style="padding:10px 0;border-bottom:2px solid ${C.blush};font-family:${SANS};font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:${C.rose};">Total</th>
      </tr>
      ${items}
    </table>
  </td></tr>

  <!-- Totals and payment -->
  <tr><td class="px" style="padding:10px 32px 22px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${sumRow('Subtotal', peso(o.subtotal))}
      ${o.delivery ? sumRow('Add-ons: Delivery fee', 'To be added', { note: "We'll tell you the fee before delivery." }) : ''}
      <tr><td colspan="2" style="border-top:1px solid ${C.line};font-size:0;line-height:0;padding-top:6px;">&nbsp;</td></tr>
      ${sumRow('Total amount', peso(o.subtotal), { strong: true, note: o.delivery ? 'Plus the delivery fee' : '' })}
      ${sumRow('Downpayment paid', peso(o.paid), { note: escapeHtml(paidHow(o)) })}
      ${o.balance > 0
        ? sumRow('Remaining balance', peso(o.balance), { note: `To pay by: ${escapeHtml(o.balanceMethod)}` })
        : sumRow('Remaining balance', peso(0), { note: 'Paid in full. Thank you!' })}
    </table>
  </td></tr>
  ${forBaker ? '' : notesBox(o, 'Your notes')}

  <!-- Thank you -->
  <tr><td align="center" style="padding:6px 32px 26px;">
    <div style="font-family:${SERIF};font-style:italic;font-size:26px;font-weight:700;color:${C.rose};">Thank you for ordering! &#9825;</div>
    <div style="font-family:${SANS};font-size:12px;color:${C.soft};padding-top:8px;line-height:1.5;">This is an order request. We'll message you once we've checked your downpayment.<br>Keep a screenshot of your payment in case we ask for it.</div>
  </td></tr>

  <!-- Footer -->
  <tr><td style="background:${C.rose};padding:18px 24px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>${footCell('Facebook', BAKERY.facebook, BAKERY.facebookLabel)}${footCell('Call or text', BAKERY.phoneLink, BAKERY.phone)}</tr>
      <tr>${footCell('Email', `mailto:${BAKERY.email}`, BAKERY.email)}${footCell('Website', SITE_URL, BAKERY.site)}</tr>
    </table>
  </td></tr>

</table>
<div style="font-family:${SANS};font-size:11px;color:${C.soft};padding-top:14px;">The Crave &amp; Crumble &middot; Homemade &middot; ${footLink(SITE_URL, BAKERY.site)}</div>
</td></tr>
</table>
</body>
</html>`;
}

export function invoiceText(o, { forBaker = false } = {}) {
  const lines = [
    forBaker ? 'NEW ORDER REQUEST' : `Hi ${o.first}, thank you for your order request! We'll check your downpayment and confirm your order soon.`,
    '',
    `THE CRAVE & CRUMBLE - INVOICE`,
    `Order no. ${o.number} - Request received, we'll confirm soon`,
    '',
    `Customer name: ${fullName(o)}`,
    `Contact number: ${o.phone}`,
    `Email: ${o.email || 'No email given'}`,
    `Order date: ${formatDate(o.placedOn)}`,
    `Pick up / Delivery: ${o.handover}`,
    `Requested ${o.delivery ? 'delivery' : 'pick-up'} date: ${formatDate(o.date)}`,
    '',
    ...o.lines.map(l => `${l.qty} x ${l.name} @ ${peso(l.price)} = ${peso(l.total)}`),
    '',
    `Subtotal: ${peso(o.subtotal)}`,
    ...(o.delivery ? ['Delivery fee: to be added'] : []),
    `Total amount: ${peso(o.subtotal)}${o.delivery ? ' plus delivery fee' : ''}`,
    `Downpayment paid: ${peso(o.paid)} (${paidHow(o)})`,
    o.balance > 0 ? `Remaining balance: ${peso(o.balance)} (to pay by ${o.balanceMethod})` : 'Remaining balance: ₱0 (paid in full)',
    '',
    `Notes, requests or allergens: ${o.notes || 'None'}`,
    '',
    'Thank you for ordering!',
    '',
    `Facebook: ${BAKERY.facebook}`,
    `Phone: ${BAKERY.phone}`,
    `Email: ${BAKERY.email}`,
    `Website: ${SITE_URL}`,
  ];
  return lines.join('\n');
}
