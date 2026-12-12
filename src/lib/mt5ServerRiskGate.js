export const NEXUS_SERVER_RISK_LIMITS = Object.freeze({
  maxDailyLossPct: 2,
  maxRiskPerTradePct: 0.5,
  maxOpenPositions: 1
});

export function evaluateMt5SnapshotRisk(snapshot) {
  if (!snapshot || typeof snapshot !== 'object' || snapshot.dailyRiskVerified !== true) {
    return { allowed: false, reason: 'Terminal daily-risk verification is missing or failed.' };
  }

  const dailyDrawdownPct = snapshot.dailyDrawdownPct;
  const maxRiskPerTradePct = snapshot.maxRiskPerTradePct;
  const openPositions = snapshot.openPositions;
  const pendingOrders = snapshot.pendingOrders;
  const balance = snapshot.balance;
  const equity = snapshot.equity;

  if (![dailyDrawdownPct, maxRiskPerTradePct, balance, equity].every(Number.isFinite) ||
      !Number.isInteger(openPositions) || !Number.isInteger(pendingOrders) ||
      openPositions < 0 || pendingOrders < 0 || balance <= 0 || equity <= 0) {
    return { allowed: false, reason: 'Terminal risk snapshot is incomplete or invalid.' };
  }
  if (dailyDrawdownPct < 0 || dailyDrawdownPct >= NEXUS_SERVER_RISK_LIMITS.maxDailyLossPct) {
    return { allowed: false, reason: 'Server daily-loss safeguard blocked the command.' };
  }
  if (maxRiskPerTradePct <= 0 || maxRiskPerTradePct > NEXUS_SERVER_RISK_LIMITS.maxRiskPerTradePct) {
    return { allowed: false, reason: 'Server per-trade risk ceiling is not satisfied.' };
  }
  if (openPositions + pendingOrders >= NEXUS_SERVER_RISK_LIMITS.maxOpenPositions) {
    return { allowed: false, reason: 'Server account-wide open-position limit is reached.' };
  }
  return { allowed: true, reason: 'Server demo risk snapshot passed.' };
}
