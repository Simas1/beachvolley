export {winningScore} from './legacy.mjs';
import * as legacy from './legacy.mjs';
import {shuffleDesk} from './shuffle.mjs';
import {redrawShuffle,mixed,swiss,shuffled,history,shuffleMatchCount} from './draws.mjs';
import {bracket,bracketDraw} from './bracket.mjs';
import {whist,whistSizes} from './whist.mjs';
import {kingFormat,initKing,kingStandings,kingAction} from './king.mjs';
export const matchFormats=['Monster-DYP','Swiss System','Round Robin','Rounds','Whist','Last One Standing','Elimination','Double Elimination'];
export const formats=[...matchFormats,kingFormat];
export const playoffs=['Elimination','Double Elimination','Direct Playoffs','Lord Have Mercy'];
export const knockout=f=>['Elimination','Double Elimination'].includes(f);
export const rotating=f=>['Monster-DYP','Last One Standing','Whist','Lord Have Mercy','Americano','Mexicano'].includes(f);
export function suggestedRounds(players) {
  // For odd n, equal participation requires a multiple of four games per
  // player. Each game supplies one partner, so round up n-1 to that multiple.
  if ([7,9,11].includes(players)){
    const gamesPerPlayer=4*Math.ceil((players-1)/4);
    return Math.ceil(players*gamesPerPlayer/(players-players%4));
  }
  if (players===6 || players===10) return 3*players/2;
  // With full courts each player can have a different partner in every round.
  return players % 4 === 0 ? players - 1 : legacy.suggestedRounds(players);
}
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
export function create(options) {
  const {title,format,courts,rounds,target,lives=3,shuffle=true,dutch=false,groups=1,byeRating=false}=options;
  const fixed=format==='Last One Standing'&&Boolean(options.fixed);
  const players=options.names.map(name=>name.trim());
  const fixedPairs=!rotating(format)||fixed;
  if(fixedPairs&&(players.length<4||players.length%2))throw Error('pairs');
  if(!formats.includes(format)||!integer(players.length,4,format==='Whist'?101:64)
    ||players.some(v=>!v||v.length>48)||new Set(players.map(x=>x.toLowerCase())).size!==players.length
    ||!integer(courts,1,25)||!integer(target,1,99)||!integer(rounds,1,101)||!integer(lives,1,12))throw Error('setup');
  const pairPlayers=knockout(format);
  const teamRoster=fixedPairs&&!pairPlayers?players.filter((_,i)=>i%2===0).map((a,i)=>[a,players[2*i+1]]):null;
  const names=teamRoster?teamRoster.map(pair=>pair.join(' / ')):players;
  const n=names.length;
  const bronze=options.bronze||false;
  if(format==='Whist'&&!whistSizes.includes(n))throw Error('whist');
  const ids=names.map((_,i)=>i), cycle=n-(n%2===0?1:0);
  const g={version:3,title,format,names,teamRoster,courts,minutes:options.minutes??15,extraMinutes:options.extraMinutes??0,target,lives,dutch,fixed,solo:false,pairPlayers,byeRating,bronze,limit:rounds,rounds:[],order:shuffle?shuffled(ids):ids};
  if(format===kingFormat)return initKing(g);
  if(format==='Monster-DYP' && [6,7,9,10,11,12].includes(n))g.plannedPartners=true;
  if(['Round Robin','Whist'].includes(format))g.limit=cycle;
  if(['Rounds','Swiss System'].includes(format))g.limit=Math.min(rounds,cycle);
  if(['Round Robin','Rounds'].includes(format)&&groups>1){
    if(!integer(groups,2,Math.floor(n/2)))throw Error('groups');
    g.groups=Array.from({length:groups},(_,i)=>g.order.filter((_,j)=>j%groups===i));
    const maxCycle=Math.max(...g.groups.map(entries=>entries.length-1+entries.length%2));
    g.limit=format==='Rounds'?Math.min(rounds,maxCycle):maxCycle;
  }
  if(format==='Last One Standing')g.limit=null;
  if(pairPlayers){
    const pairs=ids.filter(id=>id%2===0).map(id=>[id,id+1]);
    installTree(g,shuffle?shuffled(pairs):pairs);
  }
  advance(g);
  if(!options.preview&&['Round Robin','Whist'].includes(format)){
    while(g.rounds.length<g.limit)advance(g);
  }
  return g;
}
function installTree(g,sides){
  g.tree=bracket(sides,g.format==='Double Elimination',g.format==='Lord Have Mercy',g.bronze);
  g.limit=Math.max(...g.tree.map(node=>node.depth));
}
export function circle(order,r){
  const ring=order.slice();if(ring.length%2)ring.push(null);
  for(let i=0;i<r;i++)ring.splice(1,0,ring.pop());
  const pairs=[];
  for(let i=0;i<ring.length/2;i++)if(ring[i]!==null&&ring.at(-1-i)!==null)pairs.push([[ring[i]],[ring.at(-1-i)]]);
  return pairs;
}
export function matchCredit(score, side){
  const diff=score[side]-score[1-side];
  const wins=Number(diff>0);
  return {diff,wins,points:2*wins};
}
export function standings(g){
  if(g.format===kingFormat)return kingStandings(g);
  if(!g.version)return legacy.standings(g);
  const rows=g.names.map((name,id)=>({name,id,played:0,wins:0,losses:0,points:0,diff:0,byes:0,stage:0,opponents:[],lives:g.lives}));
  for(const [index,round] of g.rounds.entries()){
    for(const id of round.rest){
      const r=rows[id];r.byes++;
      if(g.byeRating&&['Swiss System','Round Robin','Rounds'].includes(g.format)){
        r.played++;r.wins++;r.points+=2;r.diff+=g.target-Math.ceil(g.target/2);
      }
    }
    for(const m of round.matches){
      if(!m.score)continue;
      m.sides.forEach((side,i)=>side.forEach(id=>{
        const r=rows[id],{diff,wins,points}=matchCredit(m.score,i);
        r.played++;r.diff+=diff;r.opponents.push(...m.sides[1-i]);r.stage=index+1;
        if(wins){r.wins++;r.points+=points;}else{r.losses++;r.lives--;}
      }));
    }
  }
  const active=rows.filter(r=>!g.members?.[r.id]?.joined&&!g.members?.[r.id]?.status);
  const minimum=active.length?0.75*Math.min(active.length,active.reduce((a,r)=>a+r.played,0)/active.length):0;
  const fieldPoints=rows.reduce((a,r)=>a+r.points,0)/Math.max(1,rows.reduce((a,r)=>a+r.played,0));
  for(const r of rows){
    r.average=r.played?r.points/r.played:0;
    const member=g.members?.[r.id];
    const correction=member&&(member.status||(member.joined&&!member.qualified))?Math.max(0,minimum-r.played):0;
    r.minimum=minimum;
    r.fair=r.played?(r.points-correction*fieldPoints)/r.played:0;r.corrected=correction>0;
    r.bh=r.opponents.reduce((a,id)=>a+rows[id].points,0);
  }
  for(const r of rows){
    r.bh2=r.opponents.reduce((a,id)=>a+rows[id].bh,0);
    r.oppAverage=r.opponents.reduce((a,id)=>a+rows[id].average,0)/Math.max(1,r.opponents.length);
  }
  const rank=g.order;
  if(g.previous)rows.splice(0,rows.length,...rows.filter(r=>rank.includes(r.id)));
  if(g.format==='Direct Playoffs'){
    const places=new Map(rank.map((id,i)=>[id,i]));
    for(const m of g.rounds[0]?.matches||[])if(m.score&&m.score[1]>m.score[0]){
      const a=m.sides[0][0],b=m.sides[1][0];places.set(a,rank.indexOf(b));places.set(b,rank.indexOf(a));
    }
    return rows.sort((a,b)=>places.get(a.id)-places.get(b.id));
  }
  const margin=r=>r.wins-r.losses;
  function keys(r){
    if(g.format==='Monster-DYP')return [r.fair,r.oppAverage,margin(r),r.diff];
    if(g.format==='Swiss System')return [r.points,r.bh,r.bh2];
    if(g.format==='Last One Standing')return [r.lives,r.stage,margin(r),r.diff];
    if(g.tree){
      const finalId=g.tree.findLastIndex(node=>node.label!=='bronze');
      const decisions=g.rounds.at(-1)?.matches||[];
      for(const m of decisions){
        if(!m.score||!m.sides.flat().includes(r.id))continue;
        const won=m.sides[Number(m.score[1]>m.score[0])].includes(r.id);
        if(m.node===finalId)return [4+Number(won),r.stage];
        if(g.tree[m.node].label==='bronze')return [2+Number(won),r.stage];
      }
      return [0,r.stage];
    }
    return [r.points,margin(r),r.diff];
  }
  for(const r of rows)r.keys=keys(r);
  return rows.sort((a,b)=>{for(let i=0;i<a.keys.length;i++)if(a.keys[i]!==b.keys[i])return b.keys[i]-a.keys[i];return rank.indexOf(a.id)-rank.indexOf(b.id);});
}
export function complete(g){
  if(g.format===kingFormat)return g.rounds.length===g.limit&&g.rounds.at(-1).ended;
  if(!g.rounds.length||g.rounds.some(r=>r.matches.some(m=>!m.score)))return false;
  // An archived draw can contain results in every round and still have skipped matches.
  if(shuffleScheduled(g)&&g.plannedMatchCount!=null&&g.rounds.flatMap(r=>r.matches).length<g.plannedMatchCount)return false;
  if(g.format==='Last One Standing')return standings(g).filter(r=>r.lives>0).length<(g.fixed?2:4);
  return g.rounds.length>=g.limit;
}
function alivePairs(g,rows){
  if(g.fixed){
    const ranked=shuffled(rows).sort((a,b)=>a.byes-b.byes);
    if(ranked.length%2)ranked.shift();
    const rank=new Map(rows.map((row,i)=>[row.id,i]));
    const pool=ranked.map(r=>r.id).sort((a,b)=>rank.get(a)-rank.get(b)),half=pool.length/2,h=history(g);
    if(!g.rounds.length)return pool.slice(0,half).map((id,i)=>[[id],[pool[i+half]]]);
    const pairs=[];
    while(pool.length){
      const a=pool.shift();pool.sort((b,c)=>h.opponent(a,b)-h.opponent(a,c)||Math.abs(rank.get(a)-rank.get(b))-Math.abs(rank.get(a)-rank.get(c)));
      pairs.push([[a],[pool.shift()]]);
    }
    return pairs;
  }
  if(rows.length<4)throw Error('four');
  return mixed(g,rows);
}
export function advance(g){
  if(g.format===kingFormat){
    if(!g.rounds.at(-1).ended||complete(g))throw Error('round');
    kingAction(g,'next');
    return;
  }
  if(!g.version)return legacy.advance(g);
  if((!['Round Robin','Whist'].includes(g.format)&&g.rounds.at(-1)?.matches.some(m=>!m.score))||(g.limit&&g.rounds.length>=g.limit)||complete(g))throw Error('round');
  appendRound(g);
}
function appendRound(g){
  const r=g.rounds.length;
  let rows=['Round Robin','Whist'].includes(g.format)?g.order.map(id=>({id})):standings(g),sides,assigned;
  if(g.tree)assigned=bracketDraw(g,r+1);
  else if(g.format==='Whist')sides=whist(g.order,r);
  else if(g.format==='Direct Playoffs')sides=g.order.flatMap((id,i)=>i%2===0&&i+1<g.order.length?[[[id],[g.order[i+1]]]]:[]);
  else if(g.format==='Swiss System'){
    sides=swiss(g,rows);
    if(!sides.length){g.limit=r;return;}
  }else if(g.format==='Last One Standing'){rows=rows.filter(x=>x.lives>0);sides=alivePairs(g,rows);}
  else if(g.format==='Monster-DYP'){
    rows=rows.filter(x=>!g.members?.[x.id]?.status);
    if(rows.length<4)throw Error('four');
    sides=mixed(g,rows);
  }else if(g.groups)sides=g.groups.flatMap(group=>r<group.length-1+group.length%2?circle(group,r):[]);
  else sides=circle(g.order,r);
  const matches=(assigned||sides.map(sides=>({sides}))).map((m,i)=>({...m,court:i%g.courts+1,wave:1+Math.floor(i/g.courts),score:null}));
  const used=new Set(matches.flatMap(m=>m.sides.flat()));
  const scheduled=g.groups?new Set(g.groups.filter(group=>r<group.length-1+group.length%2).flat()):null;
  const rest=g.tree?[]:rows.filter(x=>!used.has(x.id)&&(!scheduled||scheduled.has(x.id))).map(x=>x.id);
  g.rounds.push({rest,matches});
}
const engaged=m=>Boolean(m.score||m.draftScore||m.onCourt);
export const shuffleScheduled=g=>g?.format==='Monster-DYP'&&g.shuffleScheduled===true;

// A setup preview can be open for minutes. Only time the actual kickoff.
export function startShuffleTournament(g,now=Date.now()){
  planShuffle(g);
  for(const match of g.rounds[0].matches){
    if(match.onCourt&&!match.score)match.startedAt??=now;
  }
}

// Retain drawn matches on reload. Only an explicit roster change redraws
// unopened rounds. Rounds already in play keep their assigned participants.
export function planShuffle(g,rosterChanged=false){
  if(g?.format!=='Monster-DYP'||!g.version)return;
  if(!g.shuffleScheduled){
    const current=g.rounds.at(-1);
    const first=current.matches.find(m=>!m.score)?.wave;
    for(const m of current.matches){
      if(m.score||m.draftScore||m.wave===first)m.onCourt=m.court;
    }
    if(g.nextDraw)g.rounds.push(g.nextDraw);
    delete g.nextDraw;
    g.shuffleScheduled=true;
  }
  if(g.rounds.length>=g.limit&&!rosterChanged)return;
  const active=g.order.filter(id=>!g.members?.[id]?.status).length;
  if(rosterChanged){
    const slots=Array.from({length:g.limit},(_,i)=>{
      const existing=g.rounds[i];
      if(!existing?.matches.some(engaged))return null;
      existing.matches=existing.matches.filter(match=>{
        if(engaged(match)||match.sides.flat().every(id=>!g.members?.[id]?.status))return true;
        existing.rest.push(...match.sides.flat());
        return false;
      });
      return existing;
    });
    const retained=slots.filter(Boolean);
    const draws=redrawShuffle(g,retained,slots.length-retained.length,standings(g).map(r=>r.id));
    let next=0;
    g.rounds=slots.map(r=>r??draws[next++]??{matches:[],rest:[]});
    while(g.rounds.length&&!g.rounds.at(-1).matches.length)g.rounds.pop();
    return;
  }
  if(active>=4)while(g.rounds.length<g.limit)appendRound(g);
}
// An optional extension covers missing active partnerships without changing
// the organizer's chosen length or any already published matches.
export function coverageRounds(g){
  if(!shuffleScheduled(g)||!g.members)return [];
  return redrawShuffle(g,g.rounds);
}
export function readyShuffleMatch(g,court){
  if(!shuffleScheduled(g)||court<1||court>g.courts)return null;
  return shuffleDesk(g).courts[court-1].next;
}
export function startShuffleMatch(g,slot,now=Date.now()){
  const next=readyShuffleMatch(g,slot.court);
  if(!next||next.match!==slot.match)return false;
  next.match.onCourt=slot.court;
  next.match.startedAt=now;
  next.match.draftScore=['0','0'];
  return true;
}
// Follow the released schedule on this court. Earlier unfinished matches
// reserve their players, as do matches explicitly started out of order.
export function nextOnCourt(game,finishedRound,finishedIndex){
  const finished=game.rounds[finishedRound].matches[finishedIndex];
  if(!finished.score)return null;
  const slots=game.rounds.flatMap((r,round)=>r.matches.map((match,index)=>({round,index,match})));
  const pending=slots.filter(slot=>!slot.match.score);
  const next=pending.find(({match})=>match.court===finished.court);
  if(!next||next.round<finishedRound||
    (next.round===finishedRound&&next.match.wave<=finished.wave))return null;
  if(pending.some(({match})=>match.court===finished.court&&match.draftScore))return null;
  const players=new Set(next.match.sides.flat());
  const blocked=pending.some(({round,match})=>match!==next.match&&
    (match.draftScore||round<next.round||(round===next.round&&match.wave<next.match.wave))&&
    match.sides.flat().some(id=>players.has(id)));
  return blocked?null:next;
}
export function saveScore(g,index,score,round=g.rounds.length-1,now=Date.now()){
  const match=g.rounds[round]?.matches[index];
  const finish=shuffleScheduled(g)&&match&&!match.score;
  if(shuffleScheduled(g)&&!g.rounds[round].matches[index].onCourt&&!g.rounds[round].matches[index].score)throw Error('court');
  if(round!==g.rounds.length-1&&!shuffleScheduled(g)&&!['Round Robin','Whist'].includes(g.format))throw Error('round');
  legacy.saveScore({...g,rounds:[g.rounds[round]]},index,score);
  if(finish)match.finishedAt=now;
  if(g.format==='Monster-DYP'&&g.members){
    for(const row of standings(g)){
      const member=g.members[row.id];
      if(member?.joined&&row.played>0&&row.played>=row.minimum)member.qualified=true;
    }
  }
}
// A correction is applied to a copy so a dependent match can veto the whole edit.
export function correctedResult(game,round,index,score){
  const copy=structuredClone(game);
  const match=copy.rounds[round].matches[index];
  if(!match.score)throw Error('score');
  const winnerChanged=(match.score[0]>match.score[1])!==(score[0]>score[1]);
  legacy.saveScore({...copy,rounds:[copy.rounds[round]]},index,score);
  delete match.draftScore;
  if(!winnerChanged||round===copy.rounds.length-1)return copy;
  if(['Monster-DYP','Whist','Round Robin','Rounds'].includes(copy.format))return copy;
  const future=copy.rounds.splice(round+1);
  const occupied=m=>Boolean(m.score||m.onCourt||m.draftScore);
  const conflict=(r,m)=>{
    const error=new Error('dependent');
    error.round=r;
    error.match=m;
    throw error;
  };
  const key=sides=>sides.map(side=>side.slice().sort((a,b)=>a-b).join(',')).sort().join('/');
  for(const old of future){
    const number=copy.rounds.length+1;
    if(copy.format==='Last One Standing'){
      const active=standings(copy).filter(row=>row.lives>0).map(row=>row.id);
      const size=copy.fixed?2:4;
      const used=new Set();
      const keep=[];
      for(const m of [...old.matches].sort((a,b)=>Number(occupied(b))-Number(occupied(a)))){
        const ids=m.sides.flat();
        if(ids.every(id=>active.includes(id))){keep.push(m);ids.forEach(id=>used.add(id));}
        else if(occupied(m))conflict(number,m);
      }
      if(active.length<size)break;
      const free=active.filter(id=>!used.has(id));
      while(free.length>=size){
        const ids=free.splice(0,size);
        keep.push({sides:[ids.slice(0,size/2),ids.slice(size/2)],score:null,court:1+keep.length%copy.courts,wave:1+Math.floor(keep.length/copy.courts)});
      }
      copy.rounds.push({matches:keep,rest:free});
      continue;
    }
    if(!copy.tree&&copy.format!=='Swiss System'){
      const protectedMatch=old.matches.find(occupied);
      if(protectedMatch)conflict(number,protectedMatch);
    }
    advance(copy);
    const rebuilt=copy.rounds.at(-1);
    if(copy.rounds.length<number){
      const protectedMatch=old.matches.find(occupied);
      if(protectedMatch)conflict(number,protectedMatch);
      break;
    }
    for(const prior of old.matches){
      const at=rebuilt.matches.findIndex(m=>m.node===prior.node&&key(m.sides)===key(prior.sides));
      if(at>=0)rebuilt.matches[at]=prior;
      else if(occupied(prior))conflict(number,prior);
    }
  }
  return copy;
}

export function eligibleStandings(g){
  return standings(g).filter(row=>!g.members?.[row.id]?.status);
}

export function qualifyingReady(g){
  if(g.previous||g.tree||g.format===kingFormat||g.format==='Last One Standing')return false;
  const matches=g.rounds.flatMap(r=>r.matches);
  if(!matches.some(m=>m.score))return false;
  // Start now can leave several rounds partly played. Only live matches block a switch.
  return shuffleScheduled(g)?!matches.some(m=>!m.score&&engaged(m)):matches.every(m=>m.score);
}

function savedShuffleResults(g){
  const rounds=g.rounds.flatMap((r,i)=>{
    const matches=r.matches.filter(m=>m.score);
    return matches.length?[{...r,matches,originalNumber:i+1}]:[];
  });
  return {...g,rounds,plannedMatchCount:g.rounds.reduce((sum,r)=>sum+r.matches.length,0)};
}

export function startPlayoff(g,mode,{bronze=false,seeding='ends',playerCount,courts=g.courts,target=g.target,minutes=g.minutes??15}={}){
  if(!playoffs.includes(mode)||!qualifyingReady(g))throw Error('stage');
  if(!integer(courts,1,25)||!integer(target,1,99)||!integer(minutes,1,240))throw Error('setup');
  if(shuffleScheduled(g)&&!complete(g))g=savedShuffleResults(g);
  let order=eligibleStandings(g).map(r=>r.id);
  const pairPlayers=(rotating(g.format)&&!g.fixed)||g.solo;
  if(playerCount!==undefined){
    if(!pairPlayers||!integer(playerCount,4,order.length)||playerCount%2)throw Error('pairs');
    order=order.slice(0,playerCount);
  }
  if(g.groups){
    const pools=g.groups.map(group=>order.filter(id=>group.includes(id)));
    order=Array.from({length:Math.max(...pools.map(p=>p.length))},(_,i)=>pools.map(pool=>pool[i]).filter(id=>id!==undefined)).flat();
  }
  if(order.length<2)throw Error('stage');
  if((mode==='Lord Have Mercy'&&!pairPlayers)||(pairPlayers&&(order.length%2||order.length<4)))throw Error('pairs');
  const stage={...g,format:mode,courts,target,minutes,bronze,pairPlayers,previous:g,groups:undefined,members:undefined,order,rounds:[],limit:1};
  {
    let teams=order.map(id=>[id]);
    if(pairPlayers){
      const half=order.length/2;
      if(seeding==='random'||seeding==='adjacent'){
        const ids=seeding==='random'?shuffled(order):order;
        teams=ids.filter((_,i)=>i%2===0).map((id,i)=>[id,ids[2*i+1]]);
      }else{
        const bottom=order.slice(half);
        const partners=seeding==='ends'?bottom.reverse():seeding==='half-random'?shuffled(bottom):bottom;
        teams=order.slice(0,half).map((id,i)=>[id,partners[i]]);
      }
    }
    if(mode==='Direct Playoffs'&&pairPlayers){
      stage.teamRoster=teams.map(side=>side.map(id=>g.names[id]));
      stage.names=stage.teamRoster.map(pair=>pair.join(' / '));
      stage.order=stage.names.map((_,i)=>i);
      stage.pairPlayers=false;stage.solo=false;
    }else if(mode!=='Direct Playoffs')installTree(stage,teams);
  }
  advance(stage);return stage;
}
// A wave with several simultaneous matches ends when its last court finishes.
export function courtWaves(g){
  if(g.format===kingFormat)return {waves:g.limit,parallel:0,totalMatches:0};
  let waves=0, parallel=0, totalMatches=0;
  for(let round=0;round<(g.limit??1);round++){
    let matches=g.rounds[0].matches.length;
    if(shuffleScheduled(g)&&g.rounds[round])matches=g.rounds[round].matches.length;
    else if(g.format==='Monster-DYP'&&g.plannedPartners&&!g.members)matches=shuffleMatchCount(g.names.length,round);
    if(g.tree)matches=g.tree.filter(node=>node.depth===round+1).length;
    else if(g.groups)matches=g.groups.reduce((sum,group)=>
      sum+(round<group.length-1+group.length%2?Math.floor(group.length/2):0),0);
    totalMatches+=matches;
    waves+=Math.ceil(matches/g.courts);
    if(g.courts>1)parallel+=Math.floor(matches/g.courts)+Number(matches%g.courts>1);
  }
  return {waves,parallel,totalMatches};
}
export function tournamentWaves(g){
  if(!g.version)return legacy.tournamentWaves(g);
  return g.format==='Last One Standing'?null:courtWaves(g).waves;
}

export function checkIn(g,name,partner=''){
  name=name.trim();
  const swissOpen=g.format==='Swiss System'&&g.rounds.length===1&&g.rounds[0].matches.some(m=>!m.score);
  if(swissOpen&&g.teamRoster){
    partner=partner.trim();
    const roster=new Set(g.teamRoster.flat().map(n=>n.toLowerCase()));
    if(!name||!partner||name.length>48||partner.length>48||name.toLowerCase()===partner.toLowerCase()||
       roster.has(name.toLowerCase())||roster.has(partner.toLowerCase())||g.teamRoster.length>=32)throw Error('pairs');
  }
  if((g.format!=='Monster-DYP'&&!swissOpen)||!name||name.length>48||g.names.length>=64||g.names.some(n=>n.toLowerCase()===name.toLowerCase()))throw Error('name');
  const openRound=shuffleScheduled(g)?g.rounds.findIndex(r=>r.matches.some(m=>!m.score)):-1;
  const currentRound=openRound<0?g.rounds.length-1:openRound;
  const id=g.names.length;
  (g.members??={})[id]={joined:currentRound+1};
  if(swissOpen&&g.teamRoster){g.teamRoster.push([name,partner]);name+=' / '+partner;}
  g.names.push(name);g.order.push(id);
  const round=g.rounds[currentRound];round.rest.push(id);
  const waiting=round.rest.filter(id=>!g.members[id]?.status);
  if(swissOpen){
    if(waiting.length>=2){
      const [a,b]=waiting,i=round.matches.length;
      round.matches.push({sides:[[a],[b]],score:null,wave:1+Math.floor(i/g.courts),court:i%g.courts+1});
      round.rest=round.rest.filter(id=>id!==a&&id!==b);
    }
  }else if(waiting.length>=4){
    const drawn=shuffled(waiting).slice(0,4),i=round.matches.length;
    round.matches.push({sides:[drawn.slice(0,2),drawn.slice(2)],score:null,wave:1+Math.floor(i/g.courts),court:i%g.courts+1});
    round.rest=round.rest.filter(id=>!drawn.includes(id));
  }
}
