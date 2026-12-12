import test from 'node:test';
import assert from 'node:assert/strict';
import { getNexusAgentInterval, toNexusProviderSymbol, validateNexusAgentConfig } from './nexusAgentScheduler.js';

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
