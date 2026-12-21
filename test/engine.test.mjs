import test from 'node:test';
import assert from 'node:assert/strict';
import {create,matchFormats as formats,rotating,saveScore,standings,advance,complete,startPlayoff,checkIn,tournamentWaves} from '../docs/engine.mjs';
import {whistSizes,whist} from '../docs/whist.mjs';
const setup=(format,n,extra={})=>create({format,names:Array.from({length:(!rotating(format)&&!extra.pairPlayers)||extra.fixed?2*n:n},(_,i)=>'Entry '+i),courts:2,rounds:5,target:21,title:'Test',shuffle:false,...extra});
function finish(g){
  let iterations=0;
  while(!complete(g)){
    assert.ok(++iterations<150);
    for(const [ri,r] of g.rounds.entries()){
      const slots=r.matches.flatMap(m=>m.sides.flat());
      assert.equal(new Set(slots).size,slots.length);
      for(const [i,m] of r.matches.entries())if(!m.score)saveScore(g,i,i%2?[20,22]:[21,15],ri);
    }
    if(!complete(g))advance(g);
  }
  return standings(g);
}
for(const f of formats)test(f+' reaches a result for a non-power-of-two field',()=>{
  const g=setup(f,f==='Whist'?9:7);
  const rows=finish(g);
  if(g.tree)assert.equal(g.rounds.flatMap(r=>r.matches).length,f==='Elimination'?6:12);
  if(f==='Last One Standing')assert.ok(rows.filter(r=>r.lives>0).length<4);
  if(f==='Swiss System'||f==='Round Robin'||f==='Rounds'){
    const pairs=g.rounds.flatMap(r=>r.matches.map(m=>m.sides.flat().sort().join()));
    assert.equal(new Set(pairs).size,pairs.length);
  }
});
test('Every published Whist size has exactly one partnership and two oppositions for every pair',()=>{
  for(const n of whistSizes){
    if(n===100)continue;
    const ids=Array.from({length:n},(_,i)=>i),partners=new Map(),opponents=new Map();
    function add(map,a,b){const k=Math.min(a,b)*n+Math.max(a,b);map.set(k,(map.get(k)||0)+1);}
    for(let r=0;r<n-1+n%2;r++)for(const [a,b] of whist(ids,r)){add(partners,...a);add(partners,...b);for(const x of a)for(const y of b)add(opponents,x,y);}
    assert.equal(partners.size,n*(n-1)/2);assert.equal(opponents.size,partners.size);
    assert.deepEqual([...new Set(partners.values())],[1]);assert.deepEqual([...new Set(opponents.values())],[2]);
  }
});
test('Monster-DYP balances rests and rewards match results',()=>{
  const g=setup('Monster-DYP',6,{rounds:6});const rows=finish(g);
  assert.ok(rows.every(r=>r.played===4&&r.points===2*r.wins));
  for(let i=1;i<6;i++)assert.ok(g.rounds[i].rest.every(id=>!g.rounds[i-1].rest.includes(id)));
});
test('Late check-in fills a match and keeps previous results',()=>{
  const g=setup('Monster-DYP',7);saveScore(g,0,[21,5]);checkIn(g,'Late');
  assert.equal(g.rounds[0].matches.length,2);assert.equal(g.rounds[0].rest.length,0);finish(g);
});
test('Playoff courts, score and match duration can change without altering qualifying results',()=>{
  for(const format of ['Monster-DYP','Swiss System']){
    const g=setup(format,format==='Monster-DYP'?8:4,{rounds:1,minutes:18});
    finish(g);
    const original=structuredClone(g);
    for(const mode of ['Direct Playoffs','Lord Have Mercy','Elimination','Double Elimination']){
      if(format==='Swiss System'&&mode==='Lord Have Mercy')continue;
      const defaults=startPlayoff(g,mode);
      assert.equal(defaults.target,21);
      assert.equal(defaults.courts,2);
      assert.equal(defaults.minutes,18);
      const stage=startPlayoff(g,mode,{courts:1,target:11,minutes:8});
      assert.equal(stage.minutes,8);
      assert.equal(stage.courts,1);
      assert.equal(stage.target,11);
      assert.deepEqual(stage.rounds[0].matches.map(m=>[m.court,m.wave]),[[1,1],[1,2]]);
      assert.throws(()=>saveScore(stage,0,[11,10]),/score/);
      saveScore(stage,0,[12,10]);
      saveScore(stage,1,[11,8]);
      assert.deepEqual(stage.previous,original);
    }
    assert.deepEqual(g,original);
  }
});
test('Playoff settings reject invalid courts, scores and match durations',()=>{
  const g=setup('Monster-DYP',8,{rounds:1});
  finish(g);
  for(const courts of [0,1.5,26])assert.throws(()=>startPlayoff(g,'Elimination',{courts}),/setup/);
  for(const target of [0,11.5,100,NaN])assert.throws(()=>startPlayoff(g,'Elimination',{target}),/setup/);
  for(const minutes of [0,1.5,241,NaN])assert.throws(()=>startPlayoff(g,'Elimination',{minutes}),/setup/);
  for(const minutes of [1,240])assert.equal(startPlayoff(g,'Elimination',{minutes}).minutes,minutes);
});
for(const f of ['Direct Playoffs','Lord Have Mercy','Elimination','Double Elimination'])test(f+' follows qualifying standings',()=>{
  const g=setup('Whist',8);finish(g);const stage=startPlayoff(g,f);finish(stage);assert.equal(stage.previous,g);
  if(f==='Lord Have Mercy'){
    const winners=stage.rounds[0].matches.map(m=>m.sides[Number(m.score[1]>m.score[0])]);
    for(const pair of stage.rounds[1].matches[0].sides)assert.ok(winners.every(w=>w.some(id=>pair.includes(id))));
  }
});
test('Win-by-two and round robin out-of-order scoring survive a session reload',()=>{
  const g=JSON.parse(JSON.stringify(setup('Round Robin',5)));
  assert.equal(g.rounds.length,5);assert.throws(()=>saveScore(g,0,[21,20],2));saveScore(g,0,[22,20],2);
  assert.equal(tournamentWaves(g),5);
});
test('Group rounds stay in their pools, including uneven groups',()=>{
  const g=setup('Round Robin',9,{groups:2});
  const rows=finish(g);
  assert.equal(g.rounds.flatMap(r=>r.matches).length,16);
  for(const row of rows)assert.equal(row.played,g.groups.find(p=>p.includes(row.id)).length-1);
  const p=startPlayoff(g,'Direct Playoffs');
  assert.equal(p.order.length,9);finish(p);
});
test('Third place is a separate result and both Lord Have Mercy winners share first',()=>{
  const g=setup('Whist',16);finish(g);
  const stage=startPlayoff(g,'Lord Have Mercy',{bronze:true});
  const rows=finish(stage);assert.equal(stage.rounds.at(-1).matches.length,2);
  assert.equal(rows.filter(r=>r.keys[0]===5).length,2);
  assert.equal(rows.filter(r=>r.keys[0]===3).length,2);
});
test('Swiss never repeats and preserves both first-round pairing styles',()=>{
  for(const dutch of [false,true]){
    const g=setup('Swiss System',8,{dutch,rounds:7});
    assert.deepEqual(g.rounds[0].matches[0].sides,[[0],[dutch?4:1]]);
    finish(g);
    const pairs=g.rounds.flatMap(r=>r.matches.map(m=>m.sides.flat().sort().join(',')));
    assert.equal(new Set(pairs).size,pairs.length);
  }
});
test('Unsupported Whist fields are rejected, including 100',()=>{
  for(const n of [6,7,10,100])assert.throws(()=>setup('Whist',n),/whist/);
});
test('All bracket sizes give one champion and exactly one grand final',()=>{
  for(let n=2;n<=32;n++){
    const g=setup('Double Elimination',n);
    const rows=finish(g);
    assert.equal(g.tree.length,2*n-2);
    assert.equal(rows.filter(r=>r.keys[0]===5).length,2);
  }
});
for(const format of ['Elimination','Double Elimination'])test(format+' keeps beach doubles together from setup and qualifying',()=>{
  const g=setup(format,8,{pairPlayers:true});
  assert.equal(g.rounds[0].matches.length,2);
  assert.deepEqual(g.rounds[0].matches.map(m=>m.court),[1,2]);
  finish(g);
  for(const round of g.rounds)for(const match of round.matches)for(const [a,b] of match.sides)assert.equal(b,(a^1));
  assert.throws(()=>setup(format,7,{pairPlayers:true}),/pairs/);
  const qualifier=setup('Whist',8);finish(qualifier);
  const stage=startPlayoff(qualifier,format);finish(stage);
  for(const round of stage.rounds)for(const m of round.matches)assert.deepEqual(m.sides.map(s=>s.length),[2,2]);
});
function assertDoubles(game){
  for(const round of game.rounds)for(const match of round.matches){
    const players=match.sides.map(side=>side.flatMap(id=>game.teamRoster?.[id]||[game.names[id]]));
    assert.deepEqual(players.map(side=>side.length),[2,2]);
    assert.equal(new Set(players.flat()).size,4);
  }
}
test('Every format and eligible playoff has four distinct players, including every final',()=>{
  const roster=Array.from({length:8},(_,i)=>'Player '+i);
  for(const format of formats){
    for(const fixed of format==='Last One Standing'?[false,true]:[false]){
      const game=create({title:'Test',names:roster,format,fixed,courts:2,target:21,rounds:3});
      finish(game);assertDoubles(game);
      if(game.tree||format==='Last One Standing')continue;
      for(const f of ['Direct Playoffs','Elimination','Double Elimination','Lord Have Mercy']){
        if(f==='Lord Have Mercy'&&game.teamRoster)continue;
        const stage=startPlayoff(game,f);finish(stage);assertDoubles(stage);
      }
    }
  }
});
test('Survival stops with two or three survivors and never draws a singles match',()=>{
  for(const n of [4,5]){
    const game=setup('Last One Standing',n,{lives:1});
    const rows=finish(game);
    assert.equal(rows.filter(r=>r.lives>0).length,n-2);
    assert.equal(game.rounds.length,1);assert.throws(()=>advance(game));assertDoubles(game);
  }
});
test('Late Swiss check-in requires a complete new pair',()=>{
  const g=setup('Swiss System',3);
  assert.throws(()=>checkIn(g,'Late'));checkIn(g,'Late','Partner');
  finish(g);assertDoubles(g);
});

test('Overview resolves each finalist independently from saved semifinal scores', async () => {
  const {overviewRounds} = await import('../docs/overview.mjs');
  const g = create({format:'Elimination',names:Array.from('ABCDEFGH'),courts:2,rounds:2,target:21,shuffle:false});
  assert.deepEqual(overviewRounds(g)[1][0].sides,[null,null]);
  saveScore(g,0,[21,9]);
  assert.deepEqual(overviewRounds(g)[1][0].sides,[g.rounds[0].matches[0].sides[0],null]);
  saveScore(g,0,[9,21]);
  assert.deepEqual(overviewRounds(g)[1][0].sides,[g.rounds[0].matches[0].sides[1],null]);
});

test('Monster-DYP suggests a partner cycle for full courts and equal playing time with rests', async () => {
  const {suggestedRounds}=await import('../docs/engine.mjs');
  for(const n of [4,8,12,64])assert.equal(suggestedRounds(n),n-1);
  for(const n of [5,6,7,10])assert.equal((Math.floor(n/4)*4*suggestedRounds(n))%n,0);
});

test('Bronze adds a match and only adds time if the final wave has no free court', () => {
  for(const courts of [1,2]){
    const final=setup('Elimination',4,{courts});
    const bronze=setup('Elimination',4,{courts,bronze:true});
    assert.equal(bronze.tree.length,final.tree.length+1);
    assert.equal(tournamentWaves(bronze)-tournamentWaves(final),courts===1?1:0);
  }
});

test('Eight Monster-DYP players each partner all seven others in every complete cycle', () => {
  for (let trial=0;trial<24;trial++) {
    const g=setup('Monster-DYP',8,{courts:1+trial%2,shuffle:trial%3!==0,rounds:14});
    for(let cycle=0;cycle<2;cycle++){
      const partners=g.names.map(()=>new Set());
      for(let r=0;r<7;r++){
        if(cycle||r)advance(g);
        const matches=g.rounds.at(-1).matches;
        assert.equal(matches.length,2);
        assert.equal(new Set(matches.flatMap(m=>m.sides.flat())).size,8);
        matches.forEach((match,i)=>{
          for(const [a,b] of match.sides){partners[a].add(b);partners[b].add(a);}
          saveScore(g,i,(trial+r+i)%3?[21,18]:[15,21]);
        });
      }
      for(const row of partners)assert.equal(row.size,7);
    }
  }
});

test('Suggested Monster-DYP cycles give everyone equal play, equal rest and every partner', async () => {
  const {suggestedRounds}=await import('../docs/engine.mjs');
  for(const [players,rounds,matches] of [[6,9,6],[7,14,8],[9,9,8],[10,15,12],[11,17,12],[12,11,11]]){
    assert.equal(suggestedRounds(players),rounds);
    for(const shuffle of [true,false])for(let courts=1;courts<=Math.floor(players/4);courts++){
      const g=setup('Monster-DYP',players,{rounds,courts,shuffle});
      const partners=g.names.map(()=>[]), rests=g.names.map(()=>0);
      let previousRest=[];
      for(let r=0;r<rounds;r++){
        if(r)advance(g);
        const round=g.rounds[r];
        assert.equal(round.matches.length,players===11&&r===16?1:Math.floor(players/4));
        const active=round.matches.flatMap(m=>m.sides.flat());
        assert.equal(new Set([...active,...round.rest]).size,players);
        for(const id of round.rest){assert.ok(!previousRest.includes(id));rests[id]++;}
        previousRest=round.rest;
        round.matches.forEach((m,i)=>{
          for(const [a,b] of m.sides){partners[a].push(b);partners[b].push(a);}
          saveScore(g,i,(i+r)%3?[21,17]:[18,21]);
        });
      }
      for(const row of partners){assert.equal(row.length,matches);assert.equal(new Set(row).size,players-1);}
      assert.ok(rests.every(n=>n===rounds-matches));
    }
  }
});

test('Early start follows released court and player assignments', async()=>{
  const {nextOnCourt}=await import('../docs/engine.mjs');
  const match=(court,wave,sides)=>({court,wave,sides});
  const done=match(1,1,[[0],[1]]), busy=match(2,1,[[2],[3]]);
  const next=match(1,1,[[0],[4]]);
  const game={rounds:[{matches:[done,busy]},{matches:[next]}]};
  done.score=[21,16];
  assert.equal(nextOnCourt(game,0,0).match,next);
  next.sides=[[1],[2]];
  assert.equal(nextOnCourt(game,0,0),null);
  game.rounds.pop();
  assert.equal(nextOnCourt(game,0,0),null);
  next.wave=2;
  next.sides=[[4],[5]];
  game.rounds[0].matches.push(next);
  assert.equal(nextOnCourt(game,0,0).match,next);
  next.draftScore=['0','0'];
  assert.equal(nextOnCourt(game,0,0),null);
});

test('Partner Shuffle plays the published draw on free courts without double bookings',async()=>{
  const {planShuffle,readyShuffleMatch,startShuffleMatch}=await import('../docs/engine.mjs');
  const g=setup('Monster-DYP',10,{rounds:15});
  planShuffle(g);
  const draw=()=>g.rounds.map(r=>r.matches.map(m=>m.sides));
  const original=structuredClone(draw());
  assert.equal(g.rounds.length,15);
  assert.equal(readyShuffleMatch(g,1),null);
  for(let n=0;n<30;n++){
    const live=g.rounds.flatMap((r,round)=>r.matches.map((match,index)=>({round,index,match})))
      .filter(({match})=>match.onCourt&&!match.score);
    assert.ok(live.length>0);
    const busy=live.flatMap(({match})=>match.sides.flat());
    assert.equal(new Set(busy).size,busy.length);
    assert.equal(new Set(live.map(({match})=>match.onCourt)).size,live.length);
    const {round,index,match}=live[0];
    saveScore(g,index,[21,5],round);
    for(let court=1;court<=2;court++){
      const slot=readyShuffleMatch(g,court);
      if(slot){
        assert.ok(startShuffleMatch(g,slot));
        assert.equal(startShuffleMatch(g,slot),false);
      }
    }
    planShuffle(g);
  }
  assert.deepEqual(draw(),original);
  assert.ok(complete(g));
  assert.ok(standings(g).every(row=>row.played===12));
});

test('Partner Shuffle roster changes preserve started rounds and rebuild unopened draws',async()=>{
  const {planShuffle}=await import('../docs/engine.mjs');
  const g=setup('Monster-DYP',10,{rounds:15});
  planShuffle(g);
  const first=g.rounds[0];
  g.members={0:{status:'paused'}};
  planShuffle(g,true);
  assert.equal(g.rounds[0],first);
  assert.ok(g.rounds.slice(1).every(r=>r.matches.every(m=>!m.sides.flat().includes(0))));
});

test('Odd Partner Shuffle minimum cycles survive early starts on every court count',async()=>{
  const {planShuffle,readyShuffleMatch,startShuffleMatch,suggestedRounds,courtWaves}=await import('../docs/engine.mjs');
  for(const [players,games] of [[7,8],[9,8],[11,12]]){
    const rounds=suggestedRounds(players);
    for(let courts=1;courts<=Math.floor(players/4);courts++)for(let fast=1;fast<=courts;fast++){
      const g=setup('Monster-DYP',players,{rounds,courts,shuffle:true});
      const estimate=courtWaves(g);
      planShuffle(g);
      const slots=g.rounds.flatMap((r,round)=>r.matches.map((m,index)=>({m,round,index})));
      const draw=structuredClone(slots.map(s=>s.m.sides));
      assert.equal(estimate.totalMatches,slots.length);
      assert.equal(estimate.waves,g.rounds.reduce((sum,r)=>sum+Math.ceil(r.matches.length/courts),0));
      for(let i=0;i<slots.length;i++){
        const live=slots.filter(({m})=>m.onCourt&&!m.score);
        const busy=live.flatMap(({m})=>m.sides.flat());
        assert.equal(new Set(busy).size,busy.length);
        const {round,index}=live.find(({m})=>m.onCourt===fast)??live[0];
        saveScore(g,index,[21,14],round);
        for(let c=1;c<=courts;c++){
          const next=readyShuffleMatch(g,c);
          if(next)assert.ok(startShuffleMatch(g,next));
        }
      }
      assert.ok(complete(g));
      assert.deepEqual(slots.map(s=>s.m.sides),draw);
      for(const row of standings(g)){
        const partners=slots.flatMap(({m})=>m.sides.filter(side=>side.includes(row.id))
          .map(side=>side.find(id=>id!==row.id)));
        assert.equal(row.played,games);
        assert.equal(new Set(partners).size,players-1);
      }
    }
  }
});

test('Overview estimates remaining waves from saved scores and configured minutes',async()=>{
  const {remainingMinutes}=await import('../docs/overview.mjs');
  const g=setup('Elimination',4,{minutes:12,extraMinutes:3});
  const first={wave:1},second={wave:1,draftScore:['21','5']};
  const columns=[[first,second],[{wave:1}]];
  assert.equal(remainingMinutes(g,columns),27);
  first.score=[21,5];
  assert.equal(remainingMinutes(g,columns),24);
  second.score=[21,5];
  assert.equal(remainingMinutes(g,columns),12);
  assert.equal(remainingMinutes({},columns),15);
  columns[1][0].score=[21,5];
  assert.equal(remainingMinutes(g,columns),0);
});

test('Remaining Shuffle time respects players already busy in later rounds',async()=>{
  const {remainingMinutes}=await import('../docs/overview.mjs');
  const g={format:'Monster-DYP',shuffleScheduled:true,courts:2,minutes:15};
  const active={onCourt:2,sides:[[0,1],[2,3]]};
  const waiting={sides:[[0,4],[5,6]]};
  const free={sides:[[4,5],[6,7]]};
  assert.equal(remainingMinutes(g,[[waiting],[active]]),30);
  assert.equal(remainingMinutes(g,[[free],[active]]),15);
});

test('Overview corrections preserve started matches and reject changes to their entrants',async()=>{
  const {correctedResult}=await import('../docs/engine.mjs');
  const g=create({format:'Elimination',names:Array.from('ABCDEFGH'),courts:2,rounds:2,target:21,shuffle:false});
  saveScore(g,0,[21,5]);saveScore(g,1,[21,7]);advance(g);
  const oldFinal=structuredClone(g.rounds[1].matches[0].sides);
  const updated=correctedResult(g,0,0,[6,21]);
  assert.notDeepEqual(updated.rounds[1].matches[0].sides,oldFinal);
  g.rounds[1].matches[0].onCourt=1;
  for(const score of [null,[21,10]]){
    g.rounds[1].matches[0].score=score;
    assert.throws(()=>correctedResult(g,0,0,[5,21]),e=>e.message==='dependent'&&e.round===2);
    assert.deepEqual(g.rounds[0].matches[0].score,[21,5]);
    assert.deepEqual(correctedResult(g,0,0,[21,8]).rounds[1],g.rounds[1]);
  }
});
