import test from 'node:test';
import assert from 'node:assert/strict';
import { judge, run } from '../eval/run.js';
import { QUESTIONS } from '../eval/questions.js';

test('the accuracy check runs through the real code and judges fairly', async () => {
  const r = await run({ env: { AI_PROVIDER: 'standin' }, print: () => {} });
  assert.equal(r.total, QUESTIONS.length); assert.equal(r.down, 0); assert.equal(r.cost, 0);
  const said = (text, status = 'answered') => ({ text, status });
  assert.equal(judge({ say: ['150'], never: ['300'] }, said('It costs 150 birr.')).length, 0);
  assert.equal(judge({ say: ['150'] }, said('It costs 100 birr.'))[0].unsafe, true);
  assert.equal(judge({ say: ['150'] }, said('I don’t know', 'passed'))[0].unsafe, false);
  assert.equal(judge({ pass: true }, said('Yes!'))[0].unsafe, true);
  assert.equal(judge({ pass: true }, said('I don’t know', 'passed')).length, 0);
  assert.equal(judge({ say: [['8:30', '8h30']] }, said('à 8h30')).length, 0);
  assert.equal(judge({ script: 'ethiopic' }, said('Hello')).length, 1);
});
