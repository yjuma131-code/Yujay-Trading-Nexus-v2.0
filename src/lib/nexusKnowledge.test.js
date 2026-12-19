import test from 'node:test';
import assert from 'node:assert/strict';
import { getNexusKnowledge, NEXUS_KNOWLEDGE_VERSION } from './nexusKnowledge.js';
import { analyseMarket, evaluateRiskGate } from './nexusIntelligence.js';

test('knowledge base returns separate profiles for all three agents', () => {
  for (const agent of ['scalper', 'day', 'swing']) {
    const result = getNexusKnowledge(agent);
    assert.equal(result.agent, agent);
    assert.equal(result.version, NEXUS_KNOWLEDGE_VERSION);
    assert.ok(result.principles.length >= 8);
  }
});

test('knowledge base rejects unknown agent profiles', () => {
  assert.equal(getNexusKnowledge('unknown'), null);
});

test('native intelligence waits when there are not enough closed candles', () => {
  const candles = Array.from({ length: 20 }, (_, i) => ({
    open: 100 + i, high: 102 + i, low: 99 + i, close: 101 + i, isOpen: false
  }));
  const result = analyseMarket({ candles, agent: 'day', symbol: 'TEST', timeframe: '15m' });
  assert.equal(result.decision, 'WAIT');
  assert.equal(result.status, 'no_setup');
});

test('risk gate never enables order execution', () => {
  const result = evaluateRiskGate({
    setup: { status: 'candidate', side: 'BUY' },
    account: { balance: 1000, equity: 1000 },
    openPositions: 0,
    dailyLossAmount: 0,
    limits: { riskAmount: 5 }
  });
  assert.equal(result.executionEnabled, false);
  assert.equal(result.approved, true);
});
