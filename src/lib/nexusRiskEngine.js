/**
 * YUJAY Nexus shared risk engine.
 * Pure calculations only: this module never sends orders or connects to a broker.
 */

const finitePositive = value => Number.isFinite(Number(value)) && Number(value) > 0;

export const NEXUS_DEMO_RISK_POLICY = Object.freeze({
  demoOnly: true,
  riskPerTradePct: 0.5,
  maxDailyLossPct: 2,
  maxOpenPositions: 1
});

export function calculateRiskPlan({
  riskAmount,
  stopDistance,
  valuePerLot,
  minLot = 0.01,
  maxLot = 100,
  lotStep = 0.01
}) {
  if (![riskAmount, stopDistance, valuePerLot, minLot, maxLot, lotStep].every(finitePositive)) {
    return { valid: false, reason: 'Enter positive risk, stop distance and broker contract values.' };
  }
  if (Number(minLot) > Number(maxLot)) {
    return { valid: false, reason: 'Broker minimum volume exceeds maximum volume.' };
  }

  const risk = Number(riskAmount);
  const rawLots = risk / (Number(stopDistance) * Number(valuePerLot));
  const cappedLots = Math.min(rawLots, Number(maxLot));
  const steps = Math.floor((cappedLots + 1e-10) / Number(lotStep));
  const lots = Number((steps * Number(lotStep)).toFixed(8));

  if (!Number.isFinite(lots) || lots < Number(minLot)) {
    return {
      valid: false,
      reason: 'Calculated volume is below the broker minimum; skip this trade rather than exceed the risk limit.',
      rawLots,
      estimatedRisk: null
    };
  }

  const estimatedRisk = lots * Number(stopDistance) * Number(valuePerLot);
  return {
    valid: true,
    lots,
    rawLots,
    estimatedRisk,
    riskAmount: risk,
    riskNotExceeded: estimatedRisk <= risk + 1e-8,
    cappedByBrokerMaximum: rawLots > Number(maxLot)
  };
}

export function evaluateRiskGuards({
  enabled = false,
  accountEnvironment = 'demo',
  equity,
  dailyStartingEquity,
  dailyLossLimitPct = NEXUS_DEMO_RISK_POLICY.maxDailyLossPct,
  openPositions = 0,
  maxOpenPositions = NEXUS_DEMO_RISK_POLICY.maxOpenPositions,
  proposedRiskAmount,
  maxRiskPct = NEXUS_DEMO_RISK_POLICY.riskPerTradePct
}) {
  const hardDailyLossLimitPct = Math.min(Number(dailyLossLimitPct), NEXUS_DEMO_RISK_POLICY.maxDailyLossPct);
  const hardMaxOpenPositions = Math.min(Number(maxOpenPositions), NEXUS_DEMO_RISK_POLICY.maxOpenPositions);
  const hardMaxRiskPct = Math.min(Number(maxRiskPct), NEXUS_DEMO_RISK_POLICY.riskPerTradePct);
  const checks = [];
  const add = (name, passed, detail) => checks.push({ name, passed: Boolean(passed), detail });

  add('Agent enabled', enabled, enabled ? 'Agent is enabled for review.' : 'Agent is stopped.');
  add('Demo environment', accountEnvironment === 'demo',
    accountEnvironment === 'demo' ? 'Demo environment confirmed.' : 'Live account blocked. YUJAY execution is demo-only.');
  add('Valid equity', finitePositive(equity), finitePositive(equity) ? 'Equity is available.' : 'Verified positive account equity is required.');
  add('Daily starting equity', finitePositive(dailyStartingEquity), finitePositive(dailyStartingEquity) ? 'Daily baseline is available.' : 'Daily starting equity is required.');
  add('Position limit', Number.isFinite(hardMaxOpenPositions) && Number(openPositions) < hardMaxOpenPositions,
    Number.isFinite(hardMaxOpenPositions) && Number(openPositions) < hardMaxOpenPositions ? 'Position limit not reached.' : 'Maximum simultaneous positions reached or configured limit invalid.');

  const baseline = Number(dailyStartingEquity);
  // Equity already reflects realized P/L, so adding dailyRealizedPnl here would double-count it.
  const currentEquity = Number(equity);
  const dailyLossPct = finitePositive(dailyStartingEquity) && Number.isFinite(currentEquity)
    ? Math.max(0, baseline - currentEquity) / baseline * 100
    : Infinity;
  add('Daily loss limit', Number.isFinite(hardDailyLossLimitPct) && hardDailyLossLimitPct > 0 && dailyLossPct < hardDailyLossLimitPct,
    Number.isFinite(dailyLossPct) ? 'Current daily drawdown: ' + dailyLossPct.toFixed(2) + '%.' : 'Daily drawdown cannot be calculated.');

  const riskPct = Number(equity) > 0 ? Number(proposedRiskAmount) / Number(equity) * 100 : Infinity;
  add('Per-trade risk limit', finitePositive(proposedRiskAmount) && riskPct <= hardMaxRiskPct,
    Number.isFinite(riskPct) ? 'Proposed risk: ' + riskPct.toFixed(2) + '% of equity.' : 'Valid proposed risk and equity are required.');

  return {
    allowed: checks.every(check => check.passed),
    checks,
    dailyLossPct,
    proposedRiskPct: riskPct
  };
}
