import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GOODIES, visibleGoodies, parseAvailability, fetchAvailability, hiddenIds, photosOf } from '../goodies.js';

const ids = list => list.map(g => g.id);
const root = fileURLToPath(new URL('..', import.meta.url));

test('GOODIES has eight unique ids in order', () => {
  assert.deepEqual(ids(GOODIES), ['cheesecake', 'muffin', 'banana', 'cookies', 'crispy', 'crumblebars', 'smores', 'brownie']);
  for (const g of GOODIES) {
    assert.ok(g.name, `${g.id} has a name`);
    assert.ok(g.image, `${g.id} has an image`);
    assert.ok(g.price > 0, `${g.id} has a price`);
    assert.ok(['photo', 'drawing'].includes(g.kind), `${g.id} has a kind`);
  }
});

test('every GOODIES image file exists', () => {
  for (const g of GOODIES) for (const img of photosOf(g)) assert.ok(existsSync(root + img), `missing ${img}`);
});

test('visibleGoodies shows all when availability is null', () => {
  assert.equal(visibleGoodies(GOODIES, null).length, 8);
});

test('visibleGoodies hides only false ids and keeps order', () => {
  const shown = visibleGoodies(GOODIES, { muffin: false, smores: false, ghost: true });
  assert.deepEqual(ids(shown), ['cheesecake', 'banana', 'cookies', 'crispy', 'crumblebars', 'brownie']);
});

test('visibleGoodies treats missing ids as on', () => {
  assert.equal(visibleGoodies(GOODIES, {}).length, 8);
});

test('parseAvailability reads REST booleans', () => {
  const json = { fields: { items: { mapValue: { fields: { muffin: { booleanValue: false } } } } } };
  assert.deepEqual(parseAvailability(json), { muffin: false });
  assert.deepEqual(parseAvailability({}), {});
});

test('fetchAvailability 404 means empty', async () => {
  const fetchImpl = async () => ({ ok: false, status: 404 });
  assert.deepEqual(await fetchAvailability({ url: 'x', fetchImpl }), {});
});

test('fetchAvailability 200 parses the document', async () => {
  const body = { fields: { items: { mapValue: { fields: { crispy: { booleanValue: false } } } } } };
  const fetchImpl = async () => ({ ok: true, status: 200, json: async () => body });
  assert.deepEqual(await fetchAvailability({ url: 'x', fetchImpl }), { crispy: false });
});

test('fetchAvailability 500 or network error means null', async () => {
  assert.equal(await fetchAvailability({ url: 'x', fetchImpl: async () => ({ ok: false, status: 500 }) }), null);
  assert.equal(await fetchAvailability({ url: 'x', fetchImpl: async () => { throw new TypeError('offline'); } }), null);
});

test('fetchAvailability times out to null', async () => {
  const fetchImpl = (url, { signal }) => new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
  });
  const t0 = Date.now();
  assert.equal(await fetchAvailability({ url: 'x', fetchImpl, timeoutMs: 50 }), null);
  assert.ok(Date.now() - t0 < 1000);
});

test('hiddenIds lists the goodies left off the menu', () => {
  const menu = visibleGoodies(GOODIES, { muffin: false, smores: false });
  assert.deepEqual(hiddenIds(GOODIES, menu), ['muffin', 'smores']);
  assert.deepEqual(hiddenIds(GOODIES, GOODIES), []);
});

test('the three newer goodies use their menu names', () => {
  const name = id => GOODIES.find(g => g.id === id).name;
  assert.equal(name('crispy'), 'Butterscotch');
  assert.equal(name('crumblebars'), 'Revel Bar');
  assert.equal(name('smores'), "S'mores Brownie");
});

test('bite-size goodies carry the size pill; the original four do not', () => {
  const tag = id => GOODIES.find(g => g.id === id).tag;
  for (const id of ['crispy', 'crumblebars', 'smores', 'brownie']) assert.equal(tag(id), '1×1 bite size · 30 pieces per box');
  for (const id of ['cheesecake', 'muffin', 'banana', 'cookies']) assert.equal(tag(id), undefined);
});

test('Brownie is one goodie with two photos, box first', () => {
  const b = GOODIES.find(g => g.id === 'brownie');
  assert.equal(b.name, 'Brownie');
  assert.equal(b.kind, 'photo');
  assert.deepEqual(photosOf(b), ['assets/goodies/brownie.jpg', 'assets/goodies/brownie-2.jpg']);
  assert.equal(b.image, 'assets/goodies/brownie.jpg', 'the first photo is the one used in the order form and admin');
  assert.match(b.desc, /fudgy/i);
});

test('photosOf gives a one-photo goodie a list of one', () => {
  assert.deepEqual(photosOf({ image: 'a.jpg' }), ['a.jpg']);
  assert.deepEqual(photosOf({ image: 'a.jpg', images: ['a.jpg', 'b.jpg'] }), ['a.jpg', 'b.jpg']);
});
