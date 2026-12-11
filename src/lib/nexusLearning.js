/**
 * YUJAY Learning Engine metrics.
 * Summarises recorded outcomes; it never changes agent rules or authorises orders.
 */
const CLOSED = new Set(['win', 'loss', 'breakeven']);

function numeric(value) {
  if (value === null || value === undefined || value === '') return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

function metricsFor(records) {
  const closed = records.filter(row => CLOSED.has(row.status));
  const wins = closed.filter(row => row.status === 'win');
  const losses = closed.filter(row => row.status === 'loss');
  const rValues = closed.map(row => numeric(row.outcome_r)).filter(value => value !== null);
  const grossProfit = wins.reduce((sum, row) => sum + Math.max(0, numeric(row.pnl_amount) ?? 0), 0);
  const grossLoss = Math.abs(losses.reduce((sum, row) => sum + Math.min(0, numeric(row.pnl_amount) ?? 0), 0));
  return {
    signals: records.length,
    closedTrades: closed.length,
    pending: records.filter(row => row.status === 'pending').length,
    wins: wins.length,
    losses: losses.length,
    breakeven: closed.filter(row => row.status === 'breakeven').length,
    winRatePct: closed.length ? Number((wins.length / closed.length * 100).toFixed(2)) : null,
    averageR: rValues.length ? Number((rValues.reduce((sum, value) => sum + value, 0) / rValues.length).toFixed(3)) : null,
    profitFactor: grossLoss > 0 ? Number((grossProfit / grossLoss).toFixed(3)) : grossProfit > 0 ? null : null,
    netPnl: closed.reduce((sum, row) => sum + (numeric(row.pnl_amount) ?? 0), 0)
  };
}

export function buildLearningSummary(records = []) {
  const agents = {};
  const symbols = {};
  for (const row of records) {
    const agentKey = row.agent || 'unknown';
    const symbolKey = row.symbol || 'unknown';
    (agents[agentKey] ||= []).push(row);
    (symbols[symbolKey] ||= []).push(row);
  }
  return {
    engine: 'YUJAY-LEARNING-1',
    total: metricsFor(records),
    byAgent: Object.fromEntries(Object.entries(agents).map(([key, rows]) => [key, metricsFor(rows)])),
    bySymbol: Object.fromEntries(Object.entries(symbols).map(([key, rows]) => [key, metricsFor(rows)])),
    learningPolicy: {
      mode: 'observe_and_measure',
      automaticRuleChanges: false,
      automaticExecution: false,
      minimumEvidenceBeforeReview: 30
    }
  };
}
