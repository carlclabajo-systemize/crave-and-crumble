import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detailsErrors, orderSummaryLines, ORDER_STEPS, LEAD_DAYS } from '../order-logic.js';

const ok = { first: 'Ana', last: 'Cruz', email: '', phone: '+63 927 408 3196' };

test('the order pop-up has three steps', () => {
  assert.deepEqual(ORDER_STEPS, ['Your details', 'Your goodies', 'Downpayment']);
});

test('details pass with no email: email is optional', () => {
  assert.deepEqual(detailsErrors(ok), []);
});

test('details flag a badly typed email when one is given', () => {
  assert.deepEqual(detailsErrors({ ...ok, email: 'ana@gmail' }), ['email']);
  assert.deepEqual(detailsErrors({ ...ok, email: ' ana@gmail.com ' }), []);
});

test('details require first name, last name and phone', () => {
  assert.deepEqual(detailsErrors({ first: ' ', last: '', email: '', phone: '12' }), ['first', 'last', 'phone']);
});

test('summary lists notes and no yes/no allergy lines', () => {
  const lines = orderSummaryLines({
    ...ok, date: '2026-12-30', notes: 'Nut allergy, please no almonds',
    items: ['2 × Crispy Squares - ₱500'], total: '₱500', paid: '₱100', balance: '₱400',
  });
  assert.ok(lines.includes('Email: Not given'));
  assert.ok(lines.includes('Notes (requests or allergens): Nut allergy, please no almonds'));
  assert.ok(lines.includes('2 × Crispy Squares - ₱500'));
  assert.ok(!lines.some(l => /Nut allergy:|Milk allergy:/.test(l)));
});

test('summary shows "None" when there are no notes', () => {
  const lines = orderSummaryLines({ ...ok, email: 'ana@gmail.com', date: '', notes: '', items: [], total: '₱0', paid: '₱0', balance: '₱0' });
  assert.ok(lines.includes('Email: ana@gmail.com'));
  assert.ok(lines.includes('Notes (requests or allergens): None'));
});

test('minimum downpayment is 50%, rounded up to the next peso', async () => {
  const { DOWNPAYMENT_RATE, minDownpayment } = await import('../order-logic.js');
  assert.equal(DOWNPAYMENT_RATE, 0.5);
  assert.equal(minDownpayment(1000), 500);
  assert.equal(minDownpayment(250), 125);
  assert.equal(minDownpayment(315), 158);
  assert.equal(minDownpayment(0), 0);
});

test('rollValue eases from the old total to the new one, up or down', async () => {
  const { rollValue } = await import('../order-logic.js');
  assert.equal(rollValue(0, 320, 0), 0);
  assert.equal(rollValue(0, 320, 1), 320);
  const mid = rollValue(0, 320, 0.5);
  assert.ok(mid > 160 && mid < 320, `ease-out passes halfway early (got ${mid})`);
  assert.equal(rollValue(640, 320, 1), 320);
  assert.ok(rollValue(640, 320, 0.5) < 480);
  assert.equal(rollValue(0, 320, 1.7), 320, 'clamps past the end');
  assert.equal(Number.isInteger(rollValue(0, 333, 0.37)), true, 'whole pesos only');
});

test('summary has no payment reference line', () => {
  const lines = orderSummaryLines({ ...ok, date: '2026-12-30', notes: '', items: [], total: '₱500', paid: '₱250', balance: '₱250' });
  assert.ok(!lines.some(l => l.startsWith('Payment reference')));
  assert.ok(lines.includes('Downpayment paid: ₱250'));
  assert.ok(lines.includes('Remaining balance: ₱250'));
});

test('summary says pick up or delivery, and the payment method', () => {
  const lines = orderSummaryLines({ ...ok, date: '2026-12-30', handover: 'Delivery', payMethod: 'GCash', notes: '', items: [], total: '₱350', paid: '₱175', balance: '₱175' });
  assert.ok(lines.includes('Pick up or delivery: Delivery (delivery fee to be added)'));
  assert.ok(lines.includes('Payment method: GCash'));
  const pick = orderSummaryLines({ ...ok, date: '2026-12-30', handover: 'Pick up', payMethod: 'Bank Transfer', notes: '', items: [], total: '₱350', paid: '₱175', balance: '₱175' });
  assert.ok(pick.includes('Pick up or delivery: Pick up'));
});

test('the summary says how the remaining balance will be paid', () => {
  const base = { ...ok, date: '2026-12-30', handover: 'Pick up', payMethod: 'GCash', notes: '', items: [], total: '₱350', paid: '₱175', balance: '₱175' };
  assert.ok(orderSummaryLines({ ...base, balanceMethod: 'Cash on pick-up' }).includes('Remaining balance: ₱175 (Cash on pick-up)'));
  assert.ok(orderSummaryLines({ ...base, balance: '₱0' }).includes('Remaining balance: ₱0'));
});

test('the earliest date is 3 days ahead', () => {
  assert.equal(LEAD_DAYS, 3);
});
