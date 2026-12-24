import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { REVIEWS, initials, realReviews, sourceLine } from '../reviews.js';

const root = fileURLToPath(new URL('..', import.meta.url));

test('the three customer reviews are kept word for word', () => {
  const real = realReviews(REVIEWS);
  assert.equal(real.length, 3);
  assert.equal(real[0].quote, 'Thank you! Lami kaayo, cravings satisfied jud 😊');
  assert.match(real[1].quote, /^If you are looking for pastries sa Digos, HIGHLY RECOMMENDED kaayu ni\./);
  assert.match(real[1].quote, /TRY NYU NA$/);
  assert.match(real[2].quote, /^I can highly recommend The Crave & Crumble’s Revel Bar/);
  assert.match(real[2].quote, /10\/10!!!$/);
});

test('stars show only where the customer gave them', () => {
  const real = realReviews(REVIEWS);
  assert.equal(real[0].stars, 5);
  assert.equal(real[1].stars, undefined, 'Facebook recommendations have no star rating');
  assert.equal(real[2].stars, undefined);
});

test('placeholders are marked and sit after the real reviews', () => {
  const firstPlaceholder = REVIEWS.findIndex(r => r.placeholder);
  assert.ok(firstPlaceholder >= 3);
  assert.ok(REVIEWS.slice(firstPlaceholder).every(r => r.placeholder));
});

test('avatar initials use the first and last names', () => {
  assert.equal(initials('Jeralyn Siase'), 'JS');
  assert.equal(initials('Arnie Bulat-ag Grajo'), 'AG');
  assert.equal(initials('Jorex'), 'J');
});

test('every real review has its original screenshot as proof', () => {
  const shots = realReviews(REVIEWS).map(r => r.screenshot);
  assert.deepEqual(shots, ['assets/reviews/jeralyn-review.png', 'assets/reviews/arnie-review.png', 'assets/reviews/jorex-review.png']);
  for (const f of shots) assert.ok(existsSync(root + f), `missing ${f}`);
});

test('profile photos for Jeralyn and Arnie; Jorex has none', () => {
  const [j, a, x] = realReviews(REVIEWS);
  assert.equal(j.photo, 'assets/reviews/jeralyn-photo.png');
  assert.equal(a.photo, 'assets/reviews/arnie-photo.png');
  assert.equal(x.photo, undefined);
  for (const r of [j, a]) assert.ok(existsSync(root + r.photo), `missing ${r.photo}`);
});

test('the line under each name reads "Happy customer · Facebook"', () => {
  for (const r of realReviews(REVIEWS)) assert.equal(sourceLine(r), 'Happy customer · Facebook');
  assert.equal(sourceLine({ name: 'X' }), 'Happy customer');
});
