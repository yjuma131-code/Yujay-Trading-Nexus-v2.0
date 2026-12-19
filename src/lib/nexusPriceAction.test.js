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

test('price-action analysis identifies a close-back-above swing-low sweep', () => {
  const candles = Array.from({ length: 40 }, (_, i) => {
    const base = 100 + Math.sin(i / 2) * 2;
    return { open: base, high: base + 1, low: base - 1, close: base + 0.1 };
  });
  const pivotLow = Math.min(...candles.slice(0, -3).map(c => c.low));
  candles[candles.length - 1] = { open: pivotLow + 0.2, high: pivotLow + 0.8, low: pivotLow - 0.5, close: pivotLow + 0.3 };
  const result = analysePriceAction(candles, 1.5, 102, 101);
  assert.equal(result.liquiditySweepLow, true);
});
