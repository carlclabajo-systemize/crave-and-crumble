import { test } from 'node:test';
import assert from 'node:assert/strict';
import handler, { handleOrder, FROM, RESEND_URL } from '../api/order.js';

const NOW = new Date('2026-12-25T20:30:00Z'); // 26 Dec 2026 in the Philippines

const body = (o = {}) => ({
  first: 'Ana', last: 'Cruz', email: 'ana@example.com', phone: '+63 927 408 3196',
  items: { cheesecake: 2 }, handover: 'Pick up', date: '2026-12-29', notes: '',
  paid: 350, payMethod: 'GCash', balanceMethod: 'cash', website: '', ...o,
});

// A pretend Resend: records every email and answers with the given status codes, in order.
function fakeResend(...statuses) {
  const sent = [];
  const fetchImpl = async (url, init) => {
    sent.push({ url, headers: init.headers, msg: JSON.parse(init.body) });
    const status = statuses.shift() ?? 200;
    return { ok: status < 300, status, json: async () => ({ id: 'x' }) };
  };
  return { sent, fetchImpl };
}
const opts = r => ({ apiKey: 're_test', fetchImpl: r.fetchImpl, now: NOW, rand: () => 0.4821 });

test('emails come from the bakery domain', () => {
  assert.equal(FROM, 'The Crave & Crumble <orders@thecraveandcrumble.com>');
  assert.equal(RESEND_URL, 'https://api.resend.com/emails');
});

test('a good order emails the baker and the customer', async () => {
  const r = fakeResend();
  const out = await handleOrder(body(), opts(r));
  assert.equal(out.status, 200);
  assert.deepEqual(out.json, { ok: true, number: 'CC-261226-4821', customerEmailed: true });
  assert.equal(r.sent.length, 2);
  const [baker, customer] = r.sent;
  assert.deepEqual(baker.msg.to, ['thecraveandcrumble@gmail.com']);
  assert.equal(baker.msg.reply_to, 'ana@example.com');
  assert.match(baker.msg.subject, /^New order request - Ana Cruz/);
  assert.ok(baker.msg.html.includes('New order request') && baker.msg.text.includes('CC-261226-4821'));
  assert.deepEqual(customer.msg.to, ['ana@example.com']);
  assert.equal(customer.msg.reply_to, 'thecraveandcrumble@gmail.com');
  assert.equal(customer.msg.subject, 'Your Crave & Crumble order request (CC-261226-4821)');
  for (const s of r.sent) {
    assert.equal(s.url, RESEND_URL);
    assert.equal(s.headers.Authorization, 'Bearer re_test');
    assert.equal(s.msg.from, FROM);
    assert.ok(s.headers['Idempotency-Key'].startsWith('CC-261226-4821'));
  }
});

test('no email given: only the baker is emailed, with no reply-to', async () => {
  const r = fakeResend();
  const out = await handleOrder(body({ email: '' }), opts(r));
  assert.deepEqual(out.json, { ok: true, number: 'CC-261226-4821', customerEmailed: false });
  assert.equal(r.sent.length, 1);
  assert.equal(r.sent[0].msg.reply_to, undefined);
});

test('a bad order sends nothing and names the fields', async () => {
  const r = fakeResend();
  const out = await handleOrder(body({ phone: '', items: {} }), opts(r));
  assert.equal(out.status, 400);
  assert.equal(out.json.ok, false);
  assert.ok(out.json.errors.includes('phone') && out.json.errors.includes('items'));
  assert.equal(r.sent.length, 0);
});

test('spam is quietly accepted but never emailed', async () => {
  const r = fakeResend();
  const out = await handleOrder(body({ website: 'http://spam.example' }), opts(r));
  assert.equal(out.status, 200);
  assert.equal(out.json.ok, true);
  assert.equal(r.sent.length, 0);
});

test('a missing secret key is an error, not a silent success', async () => {
  const r = fakeResend();
  const out = await handleOrder(body(), { ...opts(r), apiKey: '' });
  assert.equal(out.status, 500);
  assert.equal(out.json.ok, false);
  assert.equal(r.sent.length, 0);
});

test('if the baker email fails, the order fails so the page can offer the backup email', async () => {
  const r = fakeResend(500);
  const out = await handleOrder(body(), opts(r));
  assert.equal(out.status, 502);
  assert.equal(out.json.ok, false);
  assert.equal(r.sent.length, 1);
});

test('if only the customer email fails, the order still counts', async () => {
  const r = fakeResend(200, 422);
  const out = await handleOrder(body(), opts(r));
  assert.equal(out.status, 200);
  assert.deepEqual(out.json, { ok: true, number: 'CC-261226-4821', customerEmailed: false });
});

test('a network error counts as a failed send, never a crash', async () => {
  const out = await handleOrder(body(), { ...opts({ fetchImpl: async () => { throw new Error('offline'); } }) });
  assert.equal(out.status, 502);
});

// The Vercel entry point: a pretend request and response.
function fakeRes() {
  const res = { code: 0, body: null, headers: {} };
  res.status = c => { res.code = c; return res; };
  res.json = b => { res.body = b; return res; };
  res.setHeader = (k, v) => { res.headers[k] = v; };
  return res;
}

test('the handler only accepts POST', async () => {
  const res = fakeRes();
  await handler({ method: 'GET' }, res);
  assert.equal(res.code, 405);
  assert.equal(res.headers.Allow, 'POST');
});

test('the handler reads a JSON string body and answers 400 for junk', async () => {
  const res = fakeRes();
  await handler({ method: 'POST', body: '{not json' }, res);
  assert.equal(res.code, 400);
  assert.equal(res.body.ok, false);
});

test('the handler answers 400 when Vercel cannot parse the JSON body', async () => {
  const res = fakeRes();
  const req = { method: 'POST' };
  Object.defineProperty(req, 'body', { get() { throw new SyntaxError('Invalid JSON'); } });
  await handler(req, res);
  assert.equal(res.code, 400);
  assert.equal(res.body.ok, false);
});
