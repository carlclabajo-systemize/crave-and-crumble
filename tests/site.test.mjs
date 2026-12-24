import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('the website uses the bakery email thecraveandcrumble@gmail.com only', () => {
  assert.ok(!page.includes('thecraveandcrumblebakes'), 'old address still on the page');
  assert.ok(page.includes('mailto:thecraveandcrumble@gmail.com'));
});

test('the order form sends to the email function', () => {
  assert.ok(page.includes("fetch('/api/order'"));
});

test('step 3 asks how the balance will be paid, with the same choices the server accepts', () => {
  assert.match(page, /id="balance-field"/);
  assert.match(page, /name="balance" value="transfer"/);
  assert.match(page, /name="balance" value="cash"/);
  assert.ok(page.includes('How will you pay the remaining balance?'));
});

test('the form has a hidden trap field for bots', () => {
  assert.match(page, /name="website"[^>]*tabindex="-1"/);
});

test('the page never offers card payments', () => {
  assert.ok(!/<option[^>]*>\s*(Credit )?Card\s*</i.test(page));
});
