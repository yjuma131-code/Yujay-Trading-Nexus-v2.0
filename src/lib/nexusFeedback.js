/**
 * Outcome feedback: compares a new candidate with this agent's own recent closed
 * paper trades on the same instrument and side. It can only make a signal stricter.
 * It never creates a signal, loosens a rule or authorises an order.
 */
const WINDOW_DAYS = 30
const MIN_SAMPLE = 12

export function applyOutcomeFeedback(analysis, records = [], now = new Date()) {
  const side = String(analysis?.decision || '').toUpperCase()
  if (side !== 'BUY' && side !== 'SELL') return analysis
  const since = now.getTime() - WINDOW_DAYS * 86400000
  const closed = records
    .filter(row => row.direction === side && (row.status === 'win' || row.status === 'loss') &&
      row.market_context?.paperTrade === true && Date.parse(row.closed_at || row.created_at) >= since)
    .sort((a, b) => Date.parse(b.closed_at || b.created_at) - Date.parse(a.closed_at || a.created_at))
    .slice(0, 40)
  const wins = closed.filter(row => row.status === 'win').length
  const averageR = closed.length ? closed.reduce((sum, row) => sum + (Number(row.outcome_r) || 0), 0) / closed.length : null
  const feedback = { sample: closed.length, wins, losses: closed.length - wins, averageR: averageR === null ? null : Number(averageR.toFixed(3)), windowDays: WINDOW_DAYS }

  let block = ''
  if (closed.length >= MIN_SAMPLE && averageR < 0) {
    block = `Recent ${side} results for this instrument are negative (${wins} wins from ${closed.length}). Waiting.`
  } else if (closed.length >= 3 && closed.slice(0, 3).every(row => row.status === 'loss') && Number(analysis.confluenceScore) < 7) {
    block = `The last three ${side} signals lost, so a stronger setup (7 of 9 or better) is required.`
  }

  if (!block) {
    const note = closed.length ? `Recent ${side} record: ${wins} wins, ${closed.length - wins} losses.` : null
    return Object.assign(analysis, { learningFeedback: feedback, reasons: note ? [...(analysis.reasons || []), note] : analysis.reasons })
  }
  return Object.assign(analysis, { learningFeedback: { ...feedback, held: true }, decision: 'WAIT', side: null, status: 'no_setup', setup: null, reasons: [block] })
}
