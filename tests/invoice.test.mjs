import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { invoiceHtml, invoiceText, emailSubject, peso, escapeHtml, SITE_URL, EMAIL_IMAGES } from '../invoice.js';

const order = (o = {}) => ({
  number: 'CC-261226-4821', placedOn: '2026-12-26',
  first: 'Ana', last: 'Cruz', email: 'ana@example.com', phone: '+63 927 408 3196',
  handover: 'Pick up', delivery: false, date: '2026-12-29', notes: 'No nuts please',
  lines: [{ id: 'cheesecake', name: 'Blueberry Cheesecake', qty: 2, price: 350, total: 700 },
          { id: 'cookies', name: 'Cookies', qty: 3, price: 60, total: 180 }],
  subtotal: 880, paid: 530, payMethod: 'GCash', balance: 350, balanceMethod: 'Cash on pick-up', ...o,
});

test('peso formats whole pesos with commas', () => {
  assert.equal(peso(1250), '₱1,250');
  assert.equal(peso(0), '₱0');
});

test('escapeHtml makes customer text safe', () => {
  assert.equal(escapeHtml(`<b>"Tom" & 'Jo'</b>`), '&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jo&#39;&lt;/b&gt;');
});

test('the invoice shows the paper invoice parts', () => {
  const h = invoiceHtml(order());
  for (const s of ['CC-261226-4821', 'Ana Cruz', '+63 927 408 3196', 'Sat, 26 Dec 2026', 'Tue, 29 Dec 2026', 'Pick up',
    'Blueberry Cheesecake', '₱700', '₱180', 'Subtotal', '₱880', 'Total amount', '₱530', 'GCash', '₱350', 'Cash on pick-up',
    'Thank you for ordering!', '/thecraveandcrumble', '0927 408 3196', 'thecraveandcrumble@gmail.com', 'thecraveandcrumble.com',
    'Baked Goodies', 'Every Crave, Worth Every Crumb.', 'No nuts please']) assert.ok(h.includes(s), s);
});

test('the invoice never offers cards and never says confirmed', () => {
  const h = invoiceHtml(order());
  assert.ok(!/\bcard\b/i.test(h.replace(/class="[^"]*"/g, '')), 'no card');
  assert.ok(!/\bconfirmed\b/i.test(h), 'no confirmed');
  assert.ok(h.includes('Request received'));
});

test('delivery orders show the delivery fee as an add-on to be added', () => {
  const h = invoiceHtml(order({ handover: 'Delivery', delivery: true, balanceMethod: 'Bank transfer (InstaPay QR)' }));
  assert.ok(h.includes('Delivery fee'));
  assert.ok(h.includes('To be added'));
  assert.ok(!invoiceHtml(order()).includes('Delivery fee'));
});

test('paid in full shows a zero balance and no balance method', () => {
  const h = invoiceHtml(order({ paid: 880, balance: 0, balanceMethod: null }));
  assert.ok(h.includes('Paid in full'));
});

test('customer text is escaped in the html', () => {
  const h = invoiceHtml(order({ first: '<script>x</script>', notes: 'a < b' }));
  assert.ok(!h.includes('<script>x'));
  assert.ok(h.includes('a &lt; b'));
});

test('the baker copy has a banner and says who to reply to', () => {
  const h = invoiceHtml(order(), { forBaker: true });
  assert.ok(h.includes('New order request'));
  assert.ok(h.includes('ana@example.com'));
  const noEmail = invoiceHtml(order({ email: '' }), { forBaker: true });
  assert.ok(noEmail.includes('No email given'));
});

test('images load from the live site and exist in the repo', () => {
  const h = invoiceHtml(order());
  assert.equal(SITE_URL, 'https://thecraveandcrumble.com');
  for (const path of Object.values(EMAIL_IMAGES)) {
    assert.ok(h.includes(`${SITE_URL}/${path}`), path);
    assert.ok(existsSync(new URL(`../${path}`, import.meta.url)), `${path} exists`);
  }
});

test('the plain-text version carries the same facts', () => {
  const t = invoiceText(order({ handover: 'Delivery', delivery: true }));
  for (const s of ['CC-261226-4821', 'Ana Cruz', '2 x Blueberry Cheesecake', '₱880', 'Delivery fee: to be added', 'Downpayment paid: ₱530 (GCash, InstaPay QR)', 'Remaining balance: ₱350'])
    assert.ok(t.includes(s), s);
  assert.ok(!t.includes('<'));
});

test('subject lines name the order number, with no em dashes', () => {
  const o = order();
  assert.equal(emailSubject(o, { forBaker: true }), 'New order request - Ana Cruz - Tue, 29 Dec 2026 (CC-261226-4821)');
  assert.equal(emailSubject(o), 'Your Crave & Crumble order request (CC-261226-4821)');
  assert.ok(!invoiceHtml(o).includes('—') && !invoiceText(o).includes('—'));
});
