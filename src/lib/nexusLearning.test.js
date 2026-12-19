import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLearningSummary } from './nexusLearning.js';

test('learning summary calculates outcome metrics by agent and symbol', () => {
  const summary = buildLearningSummary([
    { agent: 'scalper', symbol: 'XAUUSD', status: 'win', pnl_amount: 20, outcome_r: 2 },
    { agent: 'scalper', symbol: 'XAUUSD', status: 'loss', pnl_amount: -10, outcome_r: -1 },
    { agent: 'day', symbol: 'EURUSD', status: 'pending', pnl_amount: null, outcome_r: null }
  ]);
  assert.equal(summary.total.signals, 3);
  assert.equal(summary.total.closedTrades, 2);
  assert.equal(summary.total.winRatePct, 50);
  assert.equal(summary.total.averageR, 0.5);
  assert.equal(summary.total.profitFactor, 2);
  assert.equal(summary.byAgent.scalper.closedTrades, 2);
  assert.equal(summary.bySymbol.EURUSD.pending, 1);
  assert.equal(summary.learningPolicy.automaticRuleChanges, false);
  assert.equal(summary.learningPolicy.automaticExecution, false);
});

test('empty learning history returns safe empty metrics', () => {
  const summary = buildLearningSummary([]);
  assert.equal(summary.total.signals, 0);
  assert.equal(summary.total.winRatePct, null);
  assert.equal(summary.total.averageR, null);
});
