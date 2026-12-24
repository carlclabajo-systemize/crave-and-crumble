import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GOODIES } from '../goodies.js';
import { ADMIN_NAMES } from '../firebase-config.js';
import { switchStates, buildSavePayload, applyToggle, toggleMessage, authErrorMessage, formatUpdated, withTimeout, isRealSnapshot } from '../admin/admin-logic.js';

const BAKER = 'hX42bYvIwmMxvQiMXfsLd4er3m22';

test('switchStates defaults to on', () => {
  assert.ok(switchStates(GOODIES, undefined).every(s => s.on));
  assert.equal(switchStates(GOODIES, undefined).length, 8);
  const off = switchStates(GOODIES, { crispy: false }).filter(s => !s.on).map(s => s.goodie.id);
  assert.deepEqual(off, ['crispy']);
});

test('buildSavePayload uses the label, never an email', () => {
  const p = buildSavePayload('smores', false, BAKER, ADMIN_NAMES);
  assert.deepEqual(p, { items: { smores: false }, updatedBy: 'Baker' });
  assert.equal(buildSavePayload('smores', true, 'someone-else', ADMIN_NAMES).updatedBy, 'Admin');
  assert.ok(!JSON.stringify(p).includes('@'));
});

test('applyToggle reverts on failure', async () => {
  const ui = [], notes = [];
  await applyToggle({
    id: 'muffin', on: false,
    save: async () => { throw new Error('offline'); },
    setUi: (id, on) => ui.push([id, on]),
    notify: (kind, msg) => notes.push([kind, msg]),
  });
  assert.deepEqual(ui, [['muffin', false], ['muffin', true]]);
  assert.deepEqual(notes.map(n => n[0]), ['error']);
  assert.equal(notes[0][1], "Couldn't save that change. Check your internet and try again.");
});

test('applyToggle confirms on success', async () => {
  const ui = [], notes = [], saved = [];
  await applyToggle({
    id: 'muffin', on: false, name: 'BTN Muffin',
    save: async (id, on) => saved.push([id, on]),
    setUi: (id, on) => ui.push([id, on]),
    notify: (kind, msg) => notes.push([kind, msg]),
  });
  assert.deepEqual(saved, [['muffin', false]]);
  assert.deepEqual(ui, [['muffin', false]]);
  assert.deepEqual(notes, [['ok', 'BTN Muffin is now hidden from the website.']]);
});

test('toggleMessage wording', () => {
  assert.equal(toggleMessage('Cookies', true), 'Cookies is now showing on the website.');
  assert.equal(toggleMessage('Cookies', false), 'Cookies is now hidden from the website.');
});

test('authErrorMessage wording', () => {
  const wrong = "That email or password doesn't match. Please try again.";
  assert.equal(authErrorMessage('auth/invalid-credential'), wrong);
  assert.equal(authErrorMessage('auth/wrong-password'), wrong);
  assert.equal(authErrorMessage('auth/user-not-found'), wrong);
  assert.equal(authErrorMessage('auth/too-many-requests'), 'Too many tries. Please wait a few minutes and try again.');
  assert.equal(authErrorMessage('auth/network-request-failed'), 'No internet connection. Please check and try again.');
  assert.equal(authErrorMessage('auth/whatever'), 'Something went wrong. Please try again.');
});

test('formatUpdated without a date', () => {
  assert.equal(formatUpdated(null, 'Baker'), 'Not updated yet');
});

test('formatUpdated with a date names who changed it', () => {
  const s = formatUpdated(new Date(2027, 0, 3, 16, 5), 'Baker');
  assert.match(s, /^Last updated 3 Jan 2027, 4:05\s?pm by Baker$/i);
});

test('withTimeout rejects a save that never finishes', async () => {
  const t0 = Date.now();
  await assert.rejects(withTimeout(new Promise(() => {}), 50), /timed out/);
  assert.ok(Date.now() - t0 < 1000);
});

test('withTimeout passes a quick save through', async () => {
  assert.equal(await withTimeout(Promise.resolve('done'), 1000), 'done');
});

test('applyToggle reverts when the save times out', async () => {
  const ui = [], notes = [];
  await applyToggle({
    id: 'cookies', on: true,
    save: () => withTimeout(new Promise(() => {}), 50),
    setUi: (id, on) => ui.push([id, on]),
    notify: kind => notes.push(kind),
  });
  assert.deepEqual(ui, [['cookies', true], ['cookies', false]]);
  assert.deepEqual(notes, ['error']);
});

test('isRealSnapshot ignores an empty offline cache', () => {
  assert.equal(isRealSnapshot({ fromCache: true, exists: false }), false);
  assert.equal(isRealSnapshot({ fromCache: false, exists: false }), true);
  assert.equal(isRealSnapshot({ fromCache: true, exists: true }), true);
});
