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
