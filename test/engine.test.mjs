import test from 'node:test';
import assert from 'node:assert/strict';
import {create,formats,rotating,advance,saveScore,standings,suggestedRounds,tournamentWaves} from '../docs/engine.mjs';

const setup=(format,n,courts=2)=>create({format,names:Array.from({length:n},(_,i)=>'Entry '+i),courts,rounds:6,target:21,title:'Test'});
for(const format of formats) for(const n of rotating(format)?[4,7,12]:[2,3,6,9]){
  test(format+' with '+n+' entries',()=>{
    const s=setup(format,n), pairs=new Set();
    for(let i=0;i<s.limit;i++){
      const r=s.rounds[i], assigned=r.matches.flatMap(m=>m.sides.flat());
      assert.equal(new Set([...assigned,...r.rest]).size,assigned.length+r.rest.length);
      if(format!=='Knockout'||i===0) assert.equal(assigned.length+r.rest.length,n);
      assert.throws(()=>advance(s));
      for(const [j,m] of r.matches.entries()){
        assert.equal(m.wave,1+Math.floor(j/s.courts));assert.equal(m.court,1+j%s.courts);
        if(format==='Round Robin'){const p=m.sides.flat().sort().join(',');assert.ok(!pairs.has(p));pairs.add(p);}
        saveScore(s,j,[21,17]);
      }
      if(i+1<s.limit)advance(s);
    }
    assert.throws(()=>advance(s));
    if(format==='Round Robin')assert.equal(pairs.size,n*(n-1)/2);
    if(format==='Knockout')assert.equal(standings(s)[0].id,s.rounds.at(-1).matches[0].sides[0][0]);
    if(rotating(format)){const rests=standings(s).map(r=>r.byes);assert.ok(Math.max(...rests)-Math.min(...rests)<=1);}
  });
}
test('Score limits, corrections and standings',()=>{
  const s=setup('Mexicano',4);
  for(const score of [[21,21],[15,11],[22,15],[21,-1],[21,1.5]])assert.throws(()=>saveScore(s,0,score));
  saveScore(s,0,[21,10]);saveScore(s,0,[19,21]);
  const rows=standings(s);assert.equal(rows[0].points,21);assert.equal(rows[3].points,19);assert.equal(rows[0].played,1);
});
test('Four-player Mexicano changes partners through three rounds',()=>{
  const s=setup('Mexicano',4),partners=new Set();
  for(let i=0;i<3;i++){for(const pair of s.rounds[i].matches[0].sides) partners.add([...pair].sort().join());saveScore(s,0,[21,3]);advance(s);}
  assert.equal(partners.size,6);
});

test('Sets finish on the first winning rally, including extended play',()=>{
  const s=setup('Mexicano',8);
  for(const score of [[21,20],[23,20],[19,22],[22,22]]) assert.throws(()=>saveScore(s,0,score));
  for(const score of [[21,19],[20,22],[23,21],[42,40]]) saveScore(s,0,score);
  assert.equal(standings(s)[0].points,42);
  s.target=15;
  assert.throws(()=>saveScore(s,0,[15,14]));
  saveScore(s,0,[14,16]);
});

test('Suggested Mexicano schedules give every player equal matches for all roster sizes',()=>{
  for(let n=4;n<=64;n++){
    const rounds=suggestedRounds(n);
    const s=create({format:'Mexicano',title:'Test',names:Array.from({length:n},(_,i)=>String(i)),courts:2,rounds,target:21});
    let waves=0;
    for(let i=0;i<rounds;i++){
      if(i)advance(s);
      const matches=s.rounds[i].matches;
      waves+=matches.at(-1).wave;
      matches.forEach((_,j)=>saveScore(s,j,[21,18]));
    }
    assert.equal(new Set(standings(s).map(row=>row.played)).size,1);
    assert.equal(tournamentWaves(s),waves);
  }
  assert.equal(suggestedRounds(6),3);
});
test('Knockout estimate follows byes and shrinking later rounds',()=>{
  assert.equal(tournamentWaves(setup('Knockout',9,2)),5);
});
