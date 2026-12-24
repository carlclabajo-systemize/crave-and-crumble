// Vercel function: POST /api/order
// Checks the order again, then emails it through Resend: always to the baker, and to the customer
// if they gave an email. The Resend secret key comes from Vercel's settings (RESEND_API_KEY), never from the code.

import { checkOrder } from '../order-check.js';
import { invoiceHtml, invoiceText, emailSubject, BAKERY } from '../invoice.js';

export const FROM = 'The Crave & Crumble <orders@thecraveandcrumble.com>';
export const RESEND_URL = 'https://api.resend.com/emails';

// Sends one email. True when Resend accepted it; false on any error, so a failure never crashes the order.
async function sendEmail(msg, { apiKey, fetchImpl, idempotencyKey }) {
  try {
    const r = await fetchImpl(RESEND_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(msg),
    });
    if (!r.ok) console.error('Resend refused an email', r.status);
    return r.ok;
  } catch (e) {
    console.error('Resend could not be reached', e?.message);
    return false;
  }
}

// Returns { status, json } for the page. Kept apart from the Vercel handler so it can be tested.
export async function handleOrder(body, { apiKey, fetchImpl = fetch, now = new Date(), rand = Math.random } = {}) {
  const checked = checkOrder(body, { now, rand });
  if (checked.spam) return { status: 200, json: { ok: true, number: null, customerEmailed: false } };
  if (!checked.ok) return { status: 400, json: { ok: false, errors: checked.errors } };
  if (!apiKey) {
    console.error('RESEND_API_KEY is not set in Vercel');
    return { status: 500, json: { ok: false, error: 'not-configured' } };
  }

  const o = checked.order;
  const bakerMsg = {
    from: FROM, to: [BAKERY.email],
    subject: emailSubject(o, { forBaker: true }),
    html: invoiceHtml(o, { forBaker: true }), text: invoiceText(o, { forBaker: true }),
    ...(o.email ? { reply_to: o.email } : {}),
  };
  const bakerOk = await sendEmail(bakerMsg, { apiKey, fetchImpl, idempotencyKey: `${o.number}-baker` });
  if (!bakerOk) return { status: 502, json: { ok: false, error: 'send-failed' } };

  let customerEmailed = false;
  if (o.email) {
    customerEmailed = await sendEmail({
      from: FROM, to: [o.email], reply_to: BAKERY.email,
      subject: emailSubject(o), html: invoiceHtml(o), text: invoiceText(o),
    }, { apiKey, fetchImpl, idempotencyKey: `${o.number}-customer` });
  }
  return { status: 200, json: { ok: true, number: o.number, customerEmailed } };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method' });
  }
  let body = null;
  try { body = req.body; } catch { body = null; } // Vercel throws here when the JSON is broken
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  const out = await handleOrder(body, { apiKey: process.env.RESEND_API_KEY });
  return res.status(out.status).json(out.json);
}
