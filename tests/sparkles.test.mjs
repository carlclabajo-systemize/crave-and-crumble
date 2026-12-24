import { test } from 'node:test';
import assert from 'node:assert/strict';
import { farEnough, sparkleSpec, SPARKLE_COLOURS, MAX_SPARKLES } from '../sparkles.js';

test('a sparkle appears only after the cursor has moved a little way', () => {
  assert.equal(farEnough({ x: 0, y: 0 }, { x: 5, y: 5 }), false);
  assert.equal(farEnough({ x: 0, y: 0 }, { x: 12, y: 9 }), true, '15px away');
  assert.equal(farEnough(null, { x: 1, y: 1 }), true, 'the first move always sparkles');
});

test('every sparkle is pink-toned, small, and drifts downward as it fades', () => {
  const seq = [0, 0.5, 0.999];
  for (const r of seq) {
    const s = sparkleSpec(() => r);
    assert.ok(SPARKLE_COLOURS.includes(s.colour));
    assert.ok(s.size >= 10 && s.size <= 22, `size ${s.size}`);
    assert.ok(s.dy > 0, 'falls a little');
    assert.ok(Math.abs(s.dx) <= 20);
    assert.ok(s.ms >= 800 && s.ms <= 1300);
    assert.ok(['star', 'dot'].includes(s.shape));
  }
});

test('there is a cap so a fast mouse never floods the page', () => {
  assert.ok(MAX_SPARKLES > 0 && MAX_SPARKLES <= 40);
});
