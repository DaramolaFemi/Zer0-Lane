import test from 'node:test';
import assert from 'node:assert/strict';
import {createRun, updateRun} from './engine.js';

const idle = {left:false, right:false, boost:false, brake:false};
test('first pickup has a distinct sprite and a clear lane', () => {
  const run = createRun();
  run.spawnIn = 0;
  updateRun(run, idle, 1/120, () => .5);
  assert.equal(run.cells[0].kind, 'charge');
  assert.ok(run.obstacles.every(o => o.x !== run.cells[0].x));
});
test('bank once per pickup and spend only when boosting', () => {
  const run = createRun();
  run.spawnIn = 10;
  for (let i=1; i<=2; i++) {
    run.cells.push({kind:'charge', x:.5, y:600, collected:false});
    assert.deepEqual(updateRun(run,idle,1/120), ['charge']);
    assert.equal(run.bonus, i*2);
    assert.equal(run.cells.length, 0);
  }
  updateRun(run,{...idle, boost:true, brake:true},1/120);
  assert.equal(run.bonus,4);
  for(let i=0;i<480;i++) updateRun(run,{...idle,boost:true},1/120);
  assert.ok(run.bonus < .001 && run.energy > 99.99);
  updateRun(run,{...idle,boost:true},1/120);
  assert.ok(run.energy < 100);
  assert.equal(createRun().bonus,0);
});
