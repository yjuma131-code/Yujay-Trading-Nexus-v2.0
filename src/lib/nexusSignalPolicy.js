/**
 * Enforces signal frequency using the same completed/pending paper-trade records
 * used by the automatic agent cycle. Dates default to UTC unless configured.
 */
function dayKey(value, timeZone) {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(date);
}

export function evaluateNexusSignalEligibility({
  agent, records = [], now = new Date(), timeZone = 'UTC'
} = {}) {
  const signals = records.filter(row =>
    row?.market_context?.paperTrade === true &&
    ['BUY', 'SELL'].includes(String(row.direction || row.market_context?.direction || '').toUpperCase())
  );
  const blocking = signals.filter(row => agent === 'swing'
    ? !['win', 'loss'].includes(String(row.status || '').toLowerCase())
    : row.status === 'pending');
  if (blocking.length) {
    return {
      allowed: false,
      reason: agent === 'swing'
        ? 'The previous swing signal has not reached take profit or stop loss. No new swing signal will be issued until one of those levels is hit.'
        : 'This agent already has an open signal for this instrument. It must close before another signal is issued.',
      blockedBy: agent === 'swing' ? 'awaiting_tp_or_sl' : 'open_trade',
      activeTradeId: blocking[0].id || null
    };
  }

  if (agent === 'day') {
    const today = dayKey(now, timeZone);
    const usedToday = signals.find(row => dayKey(row.created_at, timeZone) === today);
    if (usedToday) {
      return {
        allowed: false,
        reason: 'Nexus Day has already issued its one signal for this instrument today. The next signal becomes available on the next trading day.',
        blockedBy: 'daily_signal_limit',
        previousSignalId: usedToday.id || null
      };
    }
  }

  return {
    allowed: true,
    reason: agent === 'day'
      ? 'Daily signal allowance is available.'
      : agent === 'swing'
        ? 'No open swing position is blocking a new signal.'
        : 'No open scalping position is blocking a new signal for this instrument.',
    blockedBy: null
  };
}
