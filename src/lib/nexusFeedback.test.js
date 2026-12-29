import test from 'node:test'
import assert from 'node:assert/strict'
import { applyOutcomeFeedback } from './nexusFeedback.js'

const now = new Date('2026-12-29T00:00:00Z')
const row = (status, days = 1) => ({ direction: 'BUY', status, outcome_r: status === 'win' ? 1.5 : -1, closed_at: new Date(now - days * 86400000).toISOString(), market_context: { paperTrade: true } })
const candidate = score => ({ decision: 'BUY', side: 'BUY', confluenceScore: score, reasons: [], setup: {} })

test('keeps a signal when there is no history', () => {
  assert.equal(applyOutcomeFeedback(candidate(5), [], now).decision, 'BUY')
})
test('requires a stronger setup after three losses', () => {
  const rows = [row('loss'), row('loss', 2), row('loss', 3)]
  assert.equal(applyOutcomeFeedback(candidate(5), rows, now).decision, 'WAIT')
  assert.equal(applyOutcomeFeedback(candidate(7), rows, now).decision, 'BUY')
})
test('holds a losing side and lets old results expire', () => {
  assert.equal(applyOutcomeFeedback(candidate(9), Array.from({ length: 12 }, () => row('loss')), now).decision, 'WAIT')
  assert.equal(applyOutcomeFeedback(candidate(5), Array.from({ length: 12 }, () => row('loss', 40)), now).decision, 'BUY')
})
