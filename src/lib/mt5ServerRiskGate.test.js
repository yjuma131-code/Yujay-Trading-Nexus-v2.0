import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateMt5SnapshotRisk, NEXUS_SERVER_RISK_LIMITS } from './mt5ServerRiskGate.js';

const safeSnapshot = () => ({
  dailyRiskVerified: true,
  dailyDrawdownPct: 0.4,
  maxRiskPerTradePct: 0.5,
  openPositions: 0,
  pendingOrders: 0,
  balance: 1000,
  equity: 996
});

test('server risk policy uses the fixed demo limits', () => {
  assert.deepEqual(NEXUS_SERVER_RISK_LIMITS, {
    maxDailyLossPct: 2,
    maxRiskPerTradePct: 0.5,
    maxOpenPositions: 1
  });
});

test('server accepts only a complete passing terminal risk snapshot', () => {
  assert.equal(evaluateMt5SnapshotRisk(safeSnapshot()).allowed, true);
});

test('server blocks a missing or failed terminal daily-risk check', () => {
  const snapshot = safeSnapshot();
  snapshot.dailyRiskVerified = false;
  assert.equal(evaluateMt5SnapshotRisk(snapshot).allowed, false);
  assert.equal(evaluateMt5SnapshotRisk(null).allowed, false);
});

test('server blocks daily drawdown at or above two percent', () => {
  const snapshot = safeSnapshot();
  snapshot.dailyDrawdownPct = 2;
  assert.equal(evaluateMt5SnapshotRisk(snapshot).allowed, false);
});

test('server blocks per-trade risk above half a percent', () => {
  const snapshot = safeSnapshot();
  snapshot.maxRiskPerTradePct = 0.51;
  assert.equal(evaluateMt5SnapshotRisk(snapshot).allowed, false);
});

test('server blocks a position or pending order already open', () => {
  const position = safeSnapshot();
  position.openPositions = 1;
  const pending = safeSnapshot();
  pending.pendingOrders = 1;
  assert.equal(evaluateMt5SnapshotRisk(position).allowed, false);
  assert.equal(evaluateMt5SnapshotRisk(pending).allowed, false);
});

test('server fails closed for missing or invalid account metrics', () => {
  const snapshot = safeSnapshot();
  snapshot.equity = NaN;
  assert.equal(evaluateMt5SnapshotRisk(snapshot).allowed, false);
});

test('server applies the risk gate before queueing and before terminal preflight delivery', () => {
  const server = readFileSync(new URL('../../server.js', import.meta.url), 'utf8');
  const matches = server.match(/evaluateMt5SnapshotRisk\(session\.account_snapshot\)/g) || [];
  assert.equal(matches.length, 2);
});

test('server.js passes the Node.js syntax check', () => {
  const serverPath = fileURLToPath(new URL('../../server.js', import.meta.url));
  const result = spawnSync(process.execPath, ['--check', serverPath], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.stdout || 'server.js syntax check failed');
});
