import test from 'node:test';
import assert from 'node:assert/strict';
import { getNexusAgentInterval, toNexusProviderSymbol, validateNexusAgentConfig, canOpenNexusPaperTrade } from './nexusAgentScheduler.js';

test('agent schedules are independent and fixed', () => {
  assert.equal(getNexusAgentInterval('scalper'), 60);
  assert.equal(getNexusAgentInterval('day'), 300);
  assert.equal(getNexusAgentInterval('swing'), 900);
  assert.equal(getNexusAgentInterval('unknown'), null);
});

test('Exness BTCUSDm uses the BTCUSD market-data feed without changing broker symbol', () => {
  assert.equal(toNexusProviderSymbol('BTCUSDm'), 'BTCUSD');
  assert.equal(toNexusProviderSymbol('XAU/USD'), 'XAU/USD');
});

test('agent config validation rejects unknown profiles and malformed instruments', () => {
  assert.equal(validateNexusAgentConfig({agent:'scalper',symbol:'BTCUSDm',timeframe:'1m',enabled:true}).valid, true);
  assert.equal(validateNexusAgentConfig({agent:'bot',symbol:'BTCUSDm',timeframe:'1m',enabled:true}).valid, false);
  assert.equal(validateNexusAgentConfig({agent:'scalper',symbol:'BTCUSDm;drop',timeframe:'1m',enabled:true}).valid, false);
  assert.equal(validateNexusAgentConfig({agent:'day',symbol:'XAU/USD',timeframe:'2m',enabled:false}).valid, false);
});

test('Day permits one paper entry per symbol per UTC day, regardless of outcome', () => {
  const now = new Date('2026-12-15T13:00:00Z');
  const today = [{ status: 'win', created_at: '2026-12-15T01:00:00Z', market_context: { paperTrade: true } }];
  const yesterday = [{ status: 'win', created_at: '2026-12-14T23:59:59Z', market_context: { paperTrade: true } }];
  assert.equal(canOpenNexusPaperTrade('day', today, now).allowed, false);
  assert.equal(canOpenNexusPaperTrade('day', yesterday, now).allowed, true);
});

test('Swing blocks another paper position only while the previous one is pending', () => {
  const pending = [{ status: 'pending', created_at: '2026-12-01T00:00:00Z', market_context: { paperTrade: true } }];
  const closed = [{ status: 'loss', created_at: '2026-12-01T00:00:00Z', market_context: { paperTrade: true } }];
  assert.equal(canOpenNexusPaperTrade('swing', pending).allowed, false);
  assert.equal(canOpenNexusPaperTrade('swing', closed).allowed, true);
});

test('Scalper paper trade creation stays disabled until safe exit controls exist', () => {
  assert.equal(canOpenNexusPaperTrade('scalper', []).allowed, false);
});
