import test from 'node:test';
import assert from 'node:assert/strict';
import {
  create, advance, complete, standings, saveScore, suggestedRounds, planShuffle,
  readyShuffleMatch, startShuffleMatch, startPlayoff, playoffs, formats, courtWaves
} from '../docs/engine.mjs';

// Each case gets an independent, reproducible draw, including randomized tie breaks.
function seededRandom(seed){
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

function play(game){
  if(game.format==='Monster-DYP')planShuffle(game);
  let saved=0;
  while(!complete(game)){
    assert.ok(saved<4096,'tournament did not terminate');
    if(game.format==='Monster-DYP'){
      for(let court=1;court<=game.courts;court++){
        const slot=readyShuffleMatch(game,court);
        if(slot)assert.ok(startShuffleMatch(game,slot));
      }
      const live=game.rounds.flatMap((r,round)=>r.matches.map((m,index)=>({m,index,round})))
        .filter(({m})=>m.onCourt&&!m.score).sort((a,b)=>a.m.onCourt-b.m.onCourt);
      const ids=live.flatMap(({m})=>m.sides.flat());
      assert.equal(new Set(ids).size,ids.length);
      assert.equal(new Set(live.map(({m})=>m.onCourt)).size,live.length);
      assert.ok(live.length,'unplayed matches but no available court');
      const {round,index}=live[0];
      saveScore(game,index,saved++%2?[22,20]:[7,21],round);
    }else{
      const before=game.rounds.length;
      for(const [r,round] of game.rounds.entries()){
        for(const [i,m] of round.matches.entries()){
          if(!m.score)saveScore(game,i,saved++%2?[22,20]:[7,21],r);
        }
      }
      if(!complete(game)){
        advance(game);
        assert.ok(complete(game)||game.rounds.length>before,'draw made no progress');
      }
    }
  }
}

function assertResults(g,n){
  const wins=g.names.map(()=>0), losses=g.names.map(()=>0), diff=g.names.map(()=>0);
  const awardedRests=g.names.map(()=>0);
  const partners=g.names.map(()=>new Set()), meetings=new Set();
  const opponents=g.names.map(()=>new Map());
  const league=['Round Robin','Rounds','Swiss System'].includes(g.format);
  const all=g.rounds.flatMap(r=>r.matches);
  for(const round of g.rounds){
    const used=new Set(), courtSlots=new Set();
    for(const m of round.matches){
      assert.ok(m.court>=1&&m.court<=g.courts&&m.wave>=1);
      const slot=m.wave+'/'+m.court;
      assert.ok(!courtSlots.has(slot));courtSlots.add(slot);
      const sides=m.sides.map(side=>side.flatMap(id=>g.teamRoster?.[id]??[g.names[id]]));
      assert.deepEqual(sides.map(side=>side.length),[2,2]);
      for(const name of sides.flat()){
        assert.ok(name&&!used.has(name),'player scheduled twice in a round');used.add(name);
      }
      const [a,b]=m.sides;
      if(league){
        const key=[a[0],b[0]].sort((x,y)=>x-y).join('/');
        assert.ok(!meetings.has(key),'repeated league fixture');meetings.add(key);
      }
      for(const [i,side] of m.sides.entries())for(const id of side){
        const delta=m.score[i]-m.score[1-i];
        if(g.format==='Last One Standing')assert.ok(losses[id]<g.lives,'eliminated entry returned');
        if(delta>0)wins[id]++;else losses[id]++;
        diff[id]+=delta;
        for(const mate of side)if(mate!==id)partners[id].add(mate);
        for(const rival of m.sides[1-i])opponents[id].set(rival,(opponents[id].get(rival)||0)+1);
      }
      if(!g.previous&&g.pairPlayers)for(const [left,right] of m.sides)assert.equal(right,left^1);
    }
    for(const id of round.rest){
      if(league&&g.byeRating)awardedRests[id]++;
      for(const name of g.teamRoster?.[id]??[g.names[id]])assert.ok(!used.has(name),'playing and resting');
    }
  }
  const points=wins.map((won,id)=>2*(won+awardedRests[id]));
  const buchholz=opponents.map(rivals=>[...rivals.keys()].reduce((sum,id)=>sum+points[id],0));
  const rows=standings(g);
  for(const row of rows){
    const id=row.id;
    assert.equal(row.played,wins[id]+losses[id]+awardedRests[id]);
    assert.equal(row.wins,wins[id]+awardedRests[id]);
    assert.equal(row.points,points[id]);
    assert.equal(row.diff,diff[id]+awardedRests[id]*Math.floor(g.target/2));
    if(g.format==='Last One Standing')assert.equal(row.lives,g.lives-losses[id]);
    if(g.format==='Swiss System'){
      assert.equal(row.bh,buchholz[id]);
      assert.equal(row.bh2,[...opponents[id].keys()].reduce((sum,rival)=>sum+buchholz[rival],0));
    }
    if(g.format==='Whist'){
      assert.equal(partners[id].size,n-1);
      assert.equal(row.played,n-1);
      assert.equal(opponents[id].size,n-1);
      for(const count of opponents[id].values())assert.equal(count,2);
    }
    if(g.format==='Monster-DYP'){
      assert.equal(row.played,4*all.length/n);
      if(n===4||(n>=6&&n<=12))assert.equal(partners[id].size,n-1);
    }
  }
  const teams=n/2;
  if(g.format==='Round Robin')assert.equal(all.length,teams*(teams-1)/2);
  if(g.format==='Rounds')assert.equal(all.length,g.limit*Math.floor(teams/2));
  if(g.format==='Last One Standing'){
    const survivors=rows.filter(r=>r.lives>0);
    assert.ok(survivors.length>0&&survivors.length<(g.fixed?2:4));
    assert.equal(rows[0].lives,Math.max(...survivors.map(r=>r.lives)));
  }
  if(g.tree){
    const total=g.format==='Double Elimination'?2*teams-2:teams-1+Number(g.bronze&&teams>=4);
    // A three-team bracket has one semifinal bye and cannot stage a bronze match.
    assert.equal(all.length,total);
    const final=all.find(m=>g.tree[m.node].label==='final')??all.filter(m=>g.tree[m.node].label!=='bronze').at(-1);
    const winner=final.sides[Number(final.score[1]>final.score[0])];
    assert.deepEqual(new Set(rows.filter(r=>r.keys[0]===5).map(r=>r.id)),new Set(winner));
  }
  if(g.format==='Direct Playoffs')assert.equal(all.length,Math.floor(g.order.length/2));
}

const modes=[
  ['Monster-DYP'],['Whist'],['Round Robin'],['Rounds'],['Swiss System'],
  ['Last One Standing'],['Last One Standing',true],['Elimination'],['Double Elimination']
];
test('Every tournament format participates in the matrix',()=>{
  assert.deepEqual(new Set([...modes.map(([format])=>format),'King of the Court']),new Set(formats));
});

for(const [variant,[format,fixed=false]] of modes.entries()){
  test(format+(fixed?' (fixed pairs)':'')+' · 4–24 players × 1–6 courts',t=>{
    const originalRandom=Math.random;
    t.after(()=>{Math.random=originalRandom;});
    for(let n=4;n<=24;n++)for(let courts=1;courts<=6;courts++){
      Math.random=seededRandom((variant+1)*10000+n*10+courts);
      try{
        const individual=format==='Monster-DYP'||format==='Whist'||(format==='Last One Standing'&&!fixed);
        const options={format,fixed,names:Array.from({length:n},(_,i)=>'Player '+i),courts,
          rounds:format==='Monster-DYP'?suggestedRounds(n):3,target:21,lives:2,
          byeRating:courts%3===0,bronze:courts%2===0,dutch:courts%2===1,shuffle:true};
        if(!individual&&n%2){assert.throws(()=>create(options),/pairs/);continue;}
        if(format==='Whist'&&n%4>1){assert.throws(()=>create(options),/whist/);continue;}
        const g=create(options);
        play(g);assertResults(g,n);
        // The engine also accepts extra available courts. Four players per
        // match still limits how many can be occupied in a wave.
        for(const r of g.rounds)for(const m of r.matches)assert.ok(m.court<=Math.floor(n/4));
        if(format==='Whist'||format==='Monster-DYP'||format==='Round Robin'){
          const fieldSize=individual?n-n%2:n;
          for(const mode of playoffs){
            if(mode==='Lord Have Mercy'&&!individual){
              assert.throws(()=>startPlayoff(g,mode),/pairs/);continue;
            }
            const stage=startPlayoff(g,mode,individual?{playerCount:fieldSize}:{});
            const estimate=courtWaves(stage);
            play(stage);assertResults(stage,fieldSize);
            const waveSizes=stage.rounds.flatMap(round=>{
              const counts=new Map();
              for(const match of round.matches)counts.set(match.wave,(counts.get(match.wave)??0)+1);
              return [...counts.values()];
            });
            assert.deepEqual(estimate,{
              waves:waveSizes.length,
              parallel:waveSizes.filter(size=>size>1).length,
              totalMatches:waveSizes.reduce((sum,size)=>sum+size,0)
            });
          }
        }
      }catch(error){throw new Error(format+', '+n+' players, '+courts+' courts: '+error.message,{cause:error});}
    }
  });
}

test('A saved set ends on the first winning rally, including after deuce',()=>{
  for(const target of [15,21]){
    const game=create({format:'Round Robin',names:['A','B','C','D'],target,rounds:1,courts:1});
    for(const reverse of [false,true]){
      const score=(a,b)=>reverse?[b,a]:[a,b];
      for(const [a,b] of [[target,0],[target,target-2],[target+1,target-1],[target+9,target+7]]){
        saveScore(game,0,score(a,b));
        assert.deepEqual(game.rounds[0].matches[0].score,score(a,b));
      }
      const previous=[...game.rounds[0].matches[0].score];
      for(const [a,b] of [[0,0],[target-1,2],[target,target-1],[target+1,0],
        [target+3,target],[target+3,target+3],[target,-1],[target,0.5]]){
        assert.throws(()=>saveScore(game,0,score(a,b)),/score/);
        assert.deepEqual(game.rounds[0].matches[0].score,previous);
      }
    }
  }
});
