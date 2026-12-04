import test from 'node:test';
import assert from 'node:assert/strict';
import {create,complete,standings,startPlayoff} from '../docs/engine.mjs';
import {kingFormat,kingResults,kingAction} from '../docs/king.mjs';

const setup=(players=10,courts=1)=>create({format:kingFormat,names:Array.from({length:players},(_,i)=>'Player '+i),courts,rounds:1,target:2,minutes:1,shuffle:false});

test('King of the Court accepts single-court doubles heats in the roster matrix',()=>{
  for(let n=4;n<=24;n++)for(let courts=1;courts<=6;courts++){
    if(n%2===0&&n<=10&&courts===1)assert.equal(setup(n,courts).names.length,n/2);
    else assert.throws(()=>setup(n,courts));
  }
});
test('challengers take the scoring side, a losing challenger queues and undo restores the order',()=>{
  const game=setup(),round=game.rounds[0];
  kingAction(game,'king',0);
  assert.deepEqual(round.rallies,[]);
  kingAction(game,'start',0);
  kingAction(game,'challenger',100);
  assert.deepEqual(kingResults(round).queue,[1,2,3,4,0]);
  assert.equal(kingResults(round).points.get(1),0);
  kingAction(game,'king',200);
  assert.deepEqual(kingResults(round).queue,[1,3,4,0,2]);
  assert.equal(kingResults(round).points.get(1),1);
  kingAction(game,'undo',300);
  assert.deepEqual(kingResults(round).queue,[1,2,3,4,0]);
});
test('timed qualifying rounds eliminate a pair, reset points and leave the final winner first',()=>{
  const game=setup();
  for(let i=0;i<2;i++){
    const r=game.rounds.at(-1);
    kingAction(game,'start',0);
    kingAction(game,'finish',100);
    assert.equal(r.ended,false);
    kingAction(game,'challenger',500);
    kingAction(game,'king',60000);
    assert.equal(r.ended,true);
    kingAction(game,'king',61000);
    assert.equal(r.rallies.length,2);
    const survivors=kingResults(r).ranking.slice(0,-1);
    kingAction(game,'next');
    assert.deepEqual(game.rounds.at(-1).order,survivors);
    assert.deepEqual(game.rounds.at(-1).rallies,[]);
  }
  kingAction(game,'start',0);
  kingAction(game,'king',5);
  kingAction(game,'king',10);
  assert.equal(complete(game),true);
  assert.deepEqual(standings(game).map(r=>r.place),[1,2,3,4,5]);
  assert.throws(()=>startPlayoff(game,'Elimination'));
  kingAction(game,'undo');
  assert.equal(complete(game),false);
  kingAction(game,'finish',60001);
  assert.equal(complete(game),true);
});
test('tied round scores use the longest streak then opening order',()=>{
  const round={order:[0,1],rallies:[true,false,true,true,false,true]};
  const stats=kingResults(round);
  assert.deepEqual([...stats.points.values()],[2,2]);
  assert.deepEqual(stats.ranking,[1,0]);
  assert.deepEqual(kingResults({...round,rallies:[]}).ranking,[0,1]);
});
