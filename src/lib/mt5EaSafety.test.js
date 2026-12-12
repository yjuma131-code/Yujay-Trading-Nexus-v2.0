import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ea = readFileSync(new URL('../../mt5/YUJAY Nexus Engine.mq5', import.meta.url), 'utf8');
const executableSource = ea
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');

test('MT5 EA remains demo-only with the agreed hard risk ceilings', () => {
  assert.match(ea, /#property version\s+"1\.14"/);
  assert.match(ea, /"dailyRiskVerified"/);
  assert.match(ea, /"dailyDrawdownPct"/);
  assert.match(ea, /"openPositions"/);
  assert.match(ea, /"pendingOrders"/);
  assert.match(ea, /NEXUS_MAX_RISK_PER_TRADE_PCT\s+0\.5/);
  assert.match(ea, /NEXUS_MAX_DAILY_LOSS_PCT\s+2\.0/);
  assert.match(ea, /NEXUS_MAX_OPEN_POSITIONS\s+1/);
  assert.match(ea, /mode\s*!=\s*ACCOUNT_TRADE_MODE_DEMO/);
});

test('daily drawdown logic neutralises balance and credit cashflows separately', () => {
  assert.match(ea, /DEAL_TYPE_BALANCE/);
  assert.match(ea, /DEAL_TYPE_CREDIT/);
  assert.match(ea, /DEAL_TYPE_BONUS/);
  assert.match(ea, /DEAL_TYPE_CORRECTION/);
  assert.match(ea, /DEAL_DIVIDEND_FRANKED/);
  assert.match(ea, /startingBalance\s*=\s*balance\s*\+\s*credit\s*-\s*realisedTradingPnl/);
  assert.match(ea, /cashflowAdjustedEquity\s*=\s*equity\s*-/);
  assert.match(ea, /!MathIsValidNumber\(lossPct\)/);
});

function adjustedDailyLoss({ balance, credit, equity, tradingPnl, balanceCashFlows, creditCashFlows }) {
  const openingEquity = balance + credit - tradingPnl - balanceCashFlows - creditCashFlows;
  const adjustedEquity = equity - balanceCashFlows - creditCashFlows;
  return {
    openingEquity,
    adjustedEquity,
    lossPct: Math.max(0, openingEquity - adjustedEquity) / openingEquity * 100
  };
}

test('cashflow adjustment does not hide trading losses after deposits or withdrawals', () => {
  const deposit = adjustedDailyLoss({
    balance: 1490, credit: 0, equity: 1490, tradingPnl: -10,
    balanceCashFlows: 500, creditCashFlows: 0
  });
  const withdrawal = adjustedDailyLoss({
    balance: 790, credit: 0, equity: 790, tradingPnl: -10,
    balanceCashFlows: -200, creditCashFlows: 0
  });
  assert.equal(deposit.openingEquity, 1000);
  assert.equal(withdrawal.openingEquity, 1000);
  assert.equal(deposit.lossPct, 1);
  assert.equal(withdrawal.lossPct, 1);
});

test('credit movements are neutralised without treating credit as account balance', () => {
  const result = adjustedDailyLoss({
    balance: 990, credit: 500, equity: 1490, tradingPnl: -10,
    balanceCashFlows: 0, creditCashFlows: 500
  });
  assert.equal(result.openingEquity, 1000);
  assert.equal(result.adjustedEquity, 990);
  assert.equal(result.lossPct, 1);
});

test('EA source contains no executable order-submission API', () => {
  assert.doesNotMatch(executableSource, /\bOrderSend\s*\(/);
  assert.doesNotMatch(executableSource, /\bCTrade\b/);
  assert.doesNotMatch(executableSource, /\.\s*(?:Buy|Sell|PositionClose)\s*\(/);
});
