import test from 'node:test';
import assert from 'node:assert/strict';
import {create, startShuffleTournament, planShuffle, saveScore, readyShuffleMatch, startShuffleMatch,
  coverageRounds, complete, correctedResult, qualifyingReady, startPlayoff, standings} from '../docs/engine.mjs';
import {fairness, shuffleDesk, duration} from '../docs/shuffle.mjs';

const names=['Paulius','Marius','Sarunas','Arta','Ernestas','Donatas','Nerijus','Simonas','Arturas','Edgaras','Erika','Darius'];
const minute=60000;
function setup(t,seed=1) {
  t.mock.method(Math,'random',()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296));
  const game=create({names,format:'Monster-DYP',courts:2,rounds:11,target:11,minutes:10});
  planShuffle(game);
  startShuffleTournament(game,0);
  return game;
}
const matches=g=>g.rounds.flatMap(r=>r.matches);

test('Free courts allow playoffs with saved scores from several partially played rounds',t=>{
  const game=setup(t);
  assert.equal(qualifyingReady(game),false);
  saveScore(game,0,[11,7],0,8*minute);
  assert.throws(()=>startPlayoff(game,'Elimination'),/stage/);
  saveScore(game,1,[6,11],0,10*minute);
  assert.equal(qualifyingReady(game),true);
  // The third match of round one is still waiting. Another court can start a later draw.
  const next=readyShuffleMatch(game,2);
  assert.ok(next.round>0);
  assert.ok(startShuffleMatch(game,next,11*minute));
  assert.throws(()=>startPlayoff(game,'Elimination'),/stage/);
  saveScore(game,next.index,[11,4],next.round,20*minute);
  const before=structuredClone(game);
  const stage=startPlayoff(game,'Elimination',{playerCount:8});
  assert.deepEqual(stage.order,standings(game).slice(0,8).map(row=>row.id));
  assert.deepEqual(stage.previous.rounds.map(r=>r.originalNumber),[1,next.round+1]);
  assert.equal(stage.previous.plannedMatchCount,33);
  assert.deepEqual(matches(stage.previous),matches(game).filter(m=>m.score));
  assert.deepEqual(fairness(stage.previous),fairness(game));
  assert.equal(complete(stage.previous),false);
  assert.deepEqual(game,before);
});

test('A partial final round stays marked as early qualifying even when every round has scores',t=>{
  const game=setup(t);
  game.rounds=game.rounds.slice(0,1);
  game.limit=1;
  for(const match of matches(game))delete match.onCourt;
  assert.equal(qualifyingReady(game),false);
  const next=readyShuffleMatch(game,1);
  startShuffleMatch(game,next,minute);
  saveScore(game,next.index,[11,5],next.round,9*minute);
  const stage=startPlayoff(game,'Direct Playoffs',{playerCount:4});
  assert.equal(matches(stage.previous).length,1);
  assert.equal(stage.previous.plannedMatchCount,3);
  assert.equal(complete(stage.previous),false);
});

function play(g,onFinish=()=>{}) {
  const planned=new Map(matches(g).map(m=>[m,structuredClone(m.sides)]));
  let now=Math.max(0,...matches(g).map(m=>m.finishedAt??0));
  for(let i=0;!complete(g);i++){
    assert.ok(i<60);
    for(const court of [1,2]){
      const slot=readyShuffleMatch(g,court);
      if(!slot)continue;
      assert.deepEqual(slot.match.sides,planned.get(slot.match));
      assert.ok(startShuffleMatch(g,slot,now));
      assert.equal(startShuffleMatch(g,slot,now),false);
    }
    const live=shuffleDesk(g).courts.map(c=>c.live).filter(Boolean);
    assert.ok(live.length>0);
    const players=live.flatMap(s=>s.ids);
    assert.equal(new Set(players).size,players.length);
    const finish=s=>s.match.startedAt+(s.match.onCourt===1?8:11)*minute;
    const slot=live.sort((a,b)=>finish(a)-finish(b))[0];
    now=finish(slot);
    saveScore(g,slot.index,[11,7],slot.round,now);
    assert.equal(duration(slot.match),slot.match.onCourt===1?8*minute:11*minute);
    onFinish(slot,i);
    for(const m of matches(g))if(!planned.has(m))planned.set(m,structuredClone(m.sides));
  }
}
function checkDraw(g){
  const active=fairness(g).filter(r=>r.id!==9);
  assert.ok(active.every(r=>!r.repeats.length));
  const totals=active.map(r=>r.played);
  assert.ok(Math.max(...totals)-Math.min(...totals)<=1);
  for(const round of g.rounds){
    const ids=round.matches.flatMap(m=>m.sides.flat());
    assert.equal(new Set(ids).size,ids.length);
  }
  const extra=coverageRounds(g);
  assert.ok(extra.length>0);
  assert.ok(extra.every(r=>r.matches.every(m=>!m.sides.flat().includes(9))));
  g.rounds.push(...extra);g.limit=g.rounds.length;
  assert.equal(coverageRounds(g).length,0);
  play(g);
  assert.ok(fairness(g).filter(r=>r.id!==9).every(r=>!r.missing.length));
}
for(const seed of [1,7,21,42,48,99,126]){
  test('12 players on 2 uneven courts, Edgaras leaves after his sixth match, Start now · '+seed,t=>{
    const g=setup(t,seed);
    let withdrawn=false;
    play(g,slot=>{
      if(withdrawn||!slot.ids.includes(9)||fairness(g)[9].played!==6)return;
      const locked=matches(g).filter(m=>m.score||m.onCourt);
      const before=structuredClone(locked);
      g.members={9:{status:'removed'}};
      planShuffle(g,true);
      assert.equal(g.limit,11);
      assert.deepEqual(matches(g).filter(m=>m.score||m.onCourt),before);
      assert.ok(matches(g).every(m=>m.score||!m.sides.flat().includes(9)));
      withdrawn=true;
    });
    assert.ok(withdrawn);
    assert.equal(fairness(g)[9].played,6);
    checkDraw(g);
  });
}

test('the 28-match example reserves later partnerships before redrawing round 4',t=>{
  const g=setup(t);
  const keys='PMSAEDNITGKR';
  const retained=['MRTI KASN PGED','IPAT KEND MGRS','PAEM TRKS INGD',null,
    'PNGI TKER MDAS','AIKD NEST PMRG','MARK PTGN ESID'];
  retained.forEach((draw,r)=>draw?.split(' ').forEach((four,i)=>{
    const m=g.rounds[r].matches[i];
    m.sides=[four.slice(0,2),four.slice(2)].map(side=>[...side].map(k=>keys.indexOf(k)));
    m.score=[11,6];
  }));
  g.members={9:{status:'removed'}};
  planShuffle(g,true);
  play(g);
  assert.equal(matches(g).length,28);
  assert.equal(fairness(g).filter(r=>r.id!==9).reduce((n,r)=>n+r.missing.length,0)/2,5);
  checkDraw(g);
});

test('timing follows actual starts, excludes invalid saves, survives reload and corrections',t=>{
  let g=setup(t);
  const first=g.rounds[0].matches[0];
  assert.throws(()=>saveScore(g,0,[4,3],0,minute));
  assert.equal(first.finishedAt,undefined);
  saveScore(g,0,[11,8],0,10*minute);
  const slot=readyShuffleMatch(g,1);
  startShuffleMatch(g,slot,11*minute);
  g=JSON.parse(JSON.stringify(g));
  saveScore(g,slot.index,[11,7],slot.round,19*minute);
  g=correctedResult(g,0,0,[8,11]);
  assert.equal(duration(g.rounds[0].matches[0]),10*minute);
  assert.equal(duration(g.rounds[slot.round].matches[slot.index]),8*minute);
  assert.equal(fairness(g).reduce((sum,r)=>sum+r.playMs,0),72*minute);
  delete g.rounds[0].matches[0].startedAt;
  assert.equal(duration(g.rounds[0].matches[0]),null);
  assert.equal(fairness(g).reduce((n,r)=>n+r.played,0),8);
});

test('prefer rested players, avoid a fourth quick game, count actual gaps in chronological order',t=>{
  const g=setup(t);
  const match=(i,start)=>({sides:[[i,i+1],[i+2,i+3]],...(start===undefined?{}:
    {score:[11,8],startedAt:start*minute,finishedAt:(start+10)*minute})});
  const tired=match(0),rested=match(4),waiting=match(8);
  g.rounds=[{matches:[match(0,22),match(4,17),match(8,0)]},
    {matches:[match(0,0),match(0,11)]},{matches:[tired,rested,waiting]}];
  const desk=shuffleDesk(g);
  assert.equal(desk.courts[0].next.match,waiting);
  assert.equal(desk.courts[1].next.match,rested);
  const row=desk.rows[0];
  assert.equal(row.playMs,30*minute);
  assert.equal(row.restMs,2*minute);
  assert.equal(row.longest,3);
  assert.deepEqual(row.repeats,[[1,3]]);
  g.rounds.push({matches:[match(0,37)]});
  assert.equal(fairness(g)[0].streak,1);
  assert.equal(fairness(g)[0].restMs,7*minute);
});
