import test from 'node:test';
import assert from 'node:assert/strict';
import { analysePriceAction } from './nexusPriceAction.js';

test('price-action analysis returns explicit structure, regime and liquidity fields', () => {
  const candles = Array.from({ length: 80 }, (_, i) => {
    const base = 100 + i * 0.25 + Math.sin(i / 2) * 1.8;
    return { open: base - 0.2, high: base + 0.9, low: base - 0.9, close: base + 0.2 };
  });
  const result = analysePriceAction(candles, 1.8, 118, 116);
  assert.ok(['bullish', 'bearish', 'mixed'].includes(result.structure));
  assert.ok(['range_or_compression', 'directional', 'transitioning'].includes(result.regime));
  assert.equal(typeof result.liquiditySweepLow, 'boolean');
  assert.equal(typeof result.liquiditySweepHigh, 'boolean');
  assert.equal(typeof result.compressed, 'boolean');
});

