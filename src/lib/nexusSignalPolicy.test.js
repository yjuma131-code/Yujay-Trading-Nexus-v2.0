import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateNexusSignalEligibility } from './nexusSignalPolicy.js';

const signal=(id,status,created_at,agent='day')=>({
  id,agent,status,created_at,direction:'BUY',
  market_context:{paperTrade:true,direction:'BUY'}
});

test('Day agent is limited to one signal per instrument per UTC day, even after closure',()=>{
  const records=[signal('today','win','2026-12-19T04:00:00.000Z')];
  assert.equal(evaluateNexusSignalEligibility({agent:'day',records,now:new Date('2026-12-19T20:00:00Z')}).allowed,false);
  assert.equal(evaluateNexusSignalEligibility({agent:'day',records,now:new Date('2026-12-20T00:01:00Z')}).allowed,true);
});

test('Swing agent cannot issue another signal while its previous trade is pending',()=>{
  const records=[signal('open','pending','2026-12-18T12:00:00.000Z','swing')];
  const result=evaluateNexusSignalEligibility({agent:'swing',records});
  assert.equal(result.allowed,false);
  assert.equal(result.blockedBy,'awaiting_tp_or_sl');
});

test('Swing agent may issue the next signal after TP or SL closes the previous trade',()=>{
  const records=[signal('closed','loss','2026-12-18T12:00:00.000Z','swing')];
  assert.equal(evaluateNexusSignalEligibility({agent:'swing',records}).allowed,true);
});

test('Scalper cannot repeat a signal for the same instrument while a paper position is open',()=>{
  const records=[signal('open','pending','2026-12-19T04:00:00.000Z','scalper')];
  assert.equal(evaluateNexusSignalEligibility({agent:'scalper',records}).allowed,false);
});

test('Swing remains blocked after a non-TP/SL closure status',()=>{
  const records=[signal('closed-early','breakeven','2026-12-18T12:00:00Z','swing')];
  const result=evaluateNexusSignalEligibility({agent:'swing',records});
  assert.equal(result.allowed,false);
  assert.equal(result.blockedBy,'awaiting_tp_or_sl');
});
