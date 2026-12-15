export const NEXUS_AGENT_INTERVALS_SECONDS = Object.freeze({
  scalper: 60,
  day: 300,
  swing: 900
});

export function getNexusAgentInterval(agent) {
  return NEXUS_AGENT_INTERVALS_SECONDS[agent] ?? null;
}

export function toNexusProviderSymbol(symbol) {
  const value = String(symbol || '').trim();
  return value === 'BTCUSDm' ? 'BTCUSD' : value;
}

export function validateNexusAgentConfig({ agent, symbol, timeframe, enabled }) {
  const errors = [];
  if (!Object.hasOwn(NEXUS_AGENT_INTERVALS_SECONDS, agent)) errors.push('Unknown agent.');
  if (typeof symbol !== 'string' || !/^[A-Za-z0-9._/-]{3,30}$/.test(symbol)) errors.push('Invalid instrument.');
  if (!['1m','5m','15m','30m','1h','4h','1d','1w'].includes(timeframe)) errors.push('Invalid timeframe.');
  if (typeof enabled !== 'boolean') errors.push('Enabled must be a boolean.');
  return { valid: errors.length === 0, errors };
}

/**
 * Scalper paper execution is intentionally disabled until a safe, monitored
 * exit model exists. Day allows one recorded paper entry per UTC date/symbol.
 * Swing allows one open paper position per symbol until TP/SL closes it.
 */
export function canOpenNexusPaperTrade(agent, records = [], now = new Date()) {
  const paperRecords = records.filter(row => row?.market_context?.paperTrade === true);
  if (agent === 'scalper') return { allowed: false, reason: 'Scalper paper execution is paused until its profit-exit and emergency-loss controls are implemented.' };
  if (agent === 'swing') {
    const open = paperRecords.some(row => row.status === 'pending');
    return open ? { allowed: false, reason: 'A Swing paper position is already open for this instrument.' } : { allowed: true, reason: null };
  }
  if (agent === 'day') {
    const date = new Date(now);
    const dayStart = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
    const tradedToday = paperRecords.some(row => {
      const created = Date.parse(row.created_at || '');
      return Number.isFinite(created) && created >= dayStart;
    });
    return tradedToday ? { allowed: false, reason: 'This instrument already has a Day paper trade recorded today (UTC).' } : { allowed: true, reason: null };
  }
  return { allowed: false, reason: 'Unknown agent.' };
}
