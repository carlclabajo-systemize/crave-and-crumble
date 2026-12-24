import { test } from 'node:test';
import assert from 'node:assert/strict';
import { phToday, orderNumber, priceOrder, balanceChoices, checkOrder, BALANCE } from '../order-check.js';

// 25 Dec 2026, 20:30 in UTC = 26 Dec 2026, 04:30 in the Philippines (UTC+8).
const NOW = new Date('2026-12-25T20:30:00Z');

const good = () => ({
  first: ' Ana ', last: 'Cruz', email: 'ana@example.com', phone: '+63 927 408 3196',
  items: { cheesecake: 2, cookies: 3 }, handover: 'Pick up', date: '2026-12-29',
  notes: 'No nuts please', paid: 530, payMethod: 'GCash', balanceMethod: 'cash', website: '',
});

test('phToday uses Philippine time, not the server clock', () => {
  assert.equal(phToday(NOW), '2026-12-26');
});

test('orderNumber is CC-YYMMDD-NNNN in Philippine time', () => {
  assert.equal(orderNumber(NOW, () => 0.4821), 'CC-261226-4821');
  assert.match(orderNumber(NOW, () => 0), /^CC-261226-\d{4}$/);
  assert.match(orderNumber(NOW, () => 0.99999), /^CC-261226-\d{4}$/);
});

test('priceOrder uses the price list, never prices sent by the page', () => {
  const { lines, subtotal } = priceOrder({ cheesecake: 2, cookies: 3, muffin: 0 });
  assert.deepEqual(lines.map(l => [l.id, l.name, l.qty, l.price, l.total]), [
    ['cheesecake', 'Blueberry Cheesecake', 2, 350, 700],
    ['cookies', 'Cookies', 3, 60, 180],
  ]);
  assert.equal(subtotal, 880);
});

test('cash is only offered for pick-up', () => {
  assert.deepEqual(balanceChoices('Pick up'), ['transfer', 'cash']);
  assert.deepEqual(balanceChoices('Delivery'), ['transfer']);
  assert.equal(BALANCE.cash, 'Cash on pick-up');
  assert.equal(BALANCE.transfer, 'Bank transfer (InstaPay QR)');
});

test('a good order passes and comes back cleaned and priced', () => {
  const r = checkOrder(good(), { now: NOW, rand: () => 0.4821 });
  assert.equal(r.ok, true);
  const o = r.order;
  assert.equal(o.number, 'CC-261226-4821');
  assert.equal(o.placedOn, '2026-12-26');
  assert.equal(o.first, 'Ana');
  assert.equal(o.subtotal, 880);
  assert.equal(o.paid, 530);
  assert.equal(o.balance, 350);
  assert.equal(o.balanceMethod, 'Cash on pick-up');
  assert.equal(o.delivery, false);
});

test('fields that need fixing are named', () => {
  const bad = { ...good(), first: '', email: 'nope', phone: '12', items: {}, handover: 'Teleport', date: '2026-12-27', payMethod: 'Card' };
  const r = checkOrder(bad, { now: NOW });
  assert.equal(r.ok, false);
  for (const f of ['first', 'email', 'phone', 'items', 'handover', 'date', 'payMethod']) assert.ok(r.errors.includes(f), f);
});

test('the date must be at least 3 days after today in the Philippines', () => {
  assert.ok(checkOrder({ ...good(), date: '2026-12-28' }, { now: NOW }).errors.includes('date'));
  assert.equal(checkOrder({ ...good(), date: '2026-12-29' }, { now: NOW }).ok, true);
  assert.ok(checkOrder({ ...good(), date: '29/12/2026' }, { now: NOW }).errors.includes('date'));
});

test('unknown goodies and silly quantities are refused', () => {
  assert.ok(checkOrder({ ...good(), items: { unicorn: 1 } }, { now: NOW }).errors.includes('items'));
  assert.ok(checkOrder({ ...good(), items: { cookies: 100 } }, { now: NOW }).errors.includes('items'));
  assert.ok(checkOrder({ ...good(), items: { cookies: 1.5 } }, { now: NOW }).errors.includes('items'));
  assert.ok(checkOrder({ ...good(), items: { cookies: -2 } }, { now: NOW }).errors.includes('items'));
});

test('the downpayment must be 50% to 100% of the total', () => {
  assert.ok(checkOrder({ ...good(), paid: 439 }, { now: NOW }).errors.includes('paid'));
  assert.equal(checkOrder({ ...good(), paid: 440 }, { now: NOW }).ok, true);
  assert.ok(checkOrder({ ...good(), paid: 881 }, { now: NOW }).errors.includes('paid'));
  assert.ok(checkOrder({ ...good(), paid: 'lots' }, { now: NOW }).errors.includes('paid'));
});

test('the balance method is required, and cash is refused for delivery', () => {
  assert.ok(checkOrder({ ...good(), balanceMethod: '' }, { now: NOW }).errors.includes('balanceMethod'));
  assert.ok(checkOrder({ ...good(), handover: 'Delivery' }, { now: NOW }).errors.includes('balanceMethod'));
  const d = checkOrder({ ...good(), handover: 'Delivery', balanceMethod: 'transfer' }, { now: NOW });
  assert.equal(d.ok, true);
  assert.equal(d.order.delivery, true);
  assert.equal(d.order.balanceMethod, 'Bank transfer (InstaPay QR)');
});

test('paying in full needs no balance method', () => {
  const r = checkOrder({ ...good(), paid: 880, balanceMethod: '' }, { now: NOW });
  assert.equal(r.ok, true);
  assert.equal(r.order.balance, 0);
  assert.equal(r.order.balanceMethod, null);
});

test('email is optional, and notes are capped', () => {
  assert.equal(checkOrder({ ...good(), email: '' }, { now: NOW }).order.email, '');
  assert.ok(checkOrder({ ...good(), notes: 'x'.repeat(1001) }, { now: NOW }).errors.includes('notes'));
  assert.equal(checkOrder({ ...good(), notes: undefined }, { now: NOW }).order.notes, '');
});

test('a filled-in trap field marks the order as spam', () => {
  const r = checkOrder({ ...good(), website: 'http://spam.example' }, { now: NOW });
  assert.equal(r.ok, false);
  assert.equal(r.spam, true);
});

test('junk input never throws', () => {
  for (const junk of [null, undefined, 'hello', 42, [], { items: 'cookies' }, { items: null }]) {
    const r = checkOrder(junk, { now: NOW });
    assert.equal(r.ok, false);
  }
});
