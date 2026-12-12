import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateRiskGuards, NEXUS_DEMO_RISK_POLICY } from './nexusRiskEngine.js';

test('demo risk policy defaults to 0.5% per trade, 2% daily loss and one open position', () => {
  assert.deepEqual(NEXUS_DEMO_RISK_POLICY, {
    demoOnly: true,
    riskPerTradePct: 0.5,
    maxDailyLossPct: 2,
    maxOpenPositions: 1
  });
});

test('demo risk gate approves only within the conservative limits', () => {
  const result = evaluateRiskGuards({
    enabled: true,
    accountEnvironment: 'demo',
    equity: 1000,
    dailyStartingEquity: 1000,
    proposedRiskAmount: 5,
    openPositions: 0
  });
  assert.equal(result.allowed, true);
  assert.equal(result.proposedRiskPct, 0.5);
});

test('demo risk gate blocks live accounts', () => {
  const result = evaluateRiskGuards({
    enabled: true,
    accountEnvironment: 'live',
    equity: 1000,
    dailyStartingEquity: 1000,
    proposedRiskAmount: 5,
    openPositions: 0
  });
  assert.equal(result.allowed, false);
  assert.equal(result.checks.find(check => check.name === 'Demo environment').passed, false);
});

test('demo risk gate blocks risk above 0.5%', () => {
  const result = evaluateRiskGuards({
    enabled: true,
    accountEnvironment: 'demo',
    equity: 1000,
    dailyStartingEquity: 1000,
    proposedRiskAmount: 5.01,
    openPositions: 0
  });
  assert.equal(result.allowed, false);
  assert.equal(result.checks.find(check => check.name === 'Per-trade risk limit').passed, false);
});

test('demo risk gate blocks daily drawdown at 2%', () => {
  const result = evaluateRiskGuards({
    enabled: true,
    accountEnvironment: 'demo',
    equity: 980,
    dailyStartingEquity: 1000,
    proposedRiskAmount: 5,
    openPositions: 0
  });
  assert.equal(result.allowed, false);
  assert.equal(result.checks.find(check => check.name === 'Daily loss limit').passed, false);
});

test('demo risk gate blocks a second open position', () => {
  const result = evaluateRiskGuards({
    enabled: true,
    accountEnvironment: 'demo',
    equity: 1000,
    dailyStartingEquity: 1000,
    proposedRiskAmount: 5,
    openPositions: 1
  });
  assert.equal(result.allowed, false);
  assert.equal(result.checks.find(check => check.name === 'Position limit').passed, false);
});

test('caller cannot relax the demo risk ceilings', () => {
  const result = evaluateRiskGuards({
    enabled: true,
    accountEnvironment: 'demo',
    equity: 1000,
    dailyStartingEquity: 1000,
    proposedRiskAmount: 6,
    openPositions: 0,
    maxRiskPct: 5,
    dailyLossLimitPct: 10,
    maxOpenPositions: 10
  });
  assert.equal(result.allowed, false);
  assert.equal(result.checks.find(check => check.name === 'Per-trade risk limit').passed, false);
});

test('caller cannot disable the demo-only account restriction', () => {
  const result = evaluateRiskGuards({
    enabled: true,
    accountEnvironment: 'live',
    equity: 1000,
    dailyStartingEquity: 1000,
    proposedRiskAmount: 5,
    openPositions: 0
  });
  assert.equal(result.allowed, false);
});
