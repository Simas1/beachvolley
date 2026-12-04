import {whist} from './whist.mjs';
export function shuffled(list) {
  const result = list.slice();
  for (let i=result.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
const pairKey=(a,b)=>a<b?a+','+b:b+','+a;
export function history(game) {
  const partners=new Map(), opponents=new Map();
  function count(map,a,b){const key=pairKey(a,b);map.set(key,(map.get(key)||0)+1);}
  for(const round of game.rounds) for(const {sides} of round.matches){
    for(const side of sides) if(side.length===2) count(partners,...side);
    for(const a of sides[0]) for(const b of sides[1]) count(opponents,a,b);
  }
  return {partner:(a,b)=>partners.get(pairKey(a,b))||0,opponent:(a,b)=>opponents.get(pairKey(a,b))||0};
}

// Edmonds' alternating-tree matching, including contraction of odd cycles.
// Ordered neighbours allow the draw to prefer nearby standings among legal pairings.
function matching(ids, neighbours) {
  const n=ids.length, mate=Array(n).fill(-1);
  function augment(root) {
    const parent=Array(n).fill(-1), base=ids.map((_,i)=>i), queued=new Set([root]), queue=[root];
    function ancestor(a,b) {
      const path=new Set();
      while(true){a=base[a];path.add(a);if(mate[a]===-1)break;a=parent[mate[a]];}
      while(!path.has(base[b])) b=parent[mate[base[b]]];
      return base[b];
    }
    function mark(v,common,child,cycle) {
      while(base[v]!==common){
        cycle.add(base[v]);cycle.add(base[mate[v]]);
        parent[v]=child;child=mate[v];v=parent[child];
      }
    }
    for(let i=0;i<queue.length;i++){
      const v=queue[i];
      for(const u of neighbours[v]){
        if(base[v]===base[u]||mate[v]===u)continue;
        if(u===root||(mate[u]!==-1&&parent[mate[u]]!==-1)){
          const common=ancestor(v,u),cycle=new Set();
          mark(v,common,u,cycle);mark(u,common,v,cycle);
          for(let j=0;j<n;j++)if(cycle.has(base[j])){
            base[j]=common;if(!queued.has(j)){queued.add(j);queue.push(j);}
          }
        }else if(parent[u]===-1){
          parent[u]=v;
          if(mate[u]===-1){
            let end=u;
            while(end!==-1){const prev=parent[end],next=mate[prev];mate[end]=prev;mate[prev]=end;end=next;}
            return true;
          }
          queued.add(mate[u]);queue.push(mate[u]);
        }
      }
    }
    return false;
  }
  for(let i=0;i<n;i++)if(mate[i]===-1)augment(i);
  return mate.includes(-1)?null:mate.flatMap((j,i)=>i<j?[[ids[i],ids[j]]]:[]);
}
function pairUp(ids,allowed,priority){
  const graph=ids.map((a,i)=>ids.map((b,j)=>({j,value:priority(a,b,i,j)}))
    .filter(({j})=>j!==i&&allowed(a,ids[j])).sort((x,y)=>x.value-y.value).map(x=>x.j));
  return matching(ids,graph);
}
export function swiss(game,rows) {
  const h=history(game), points=new Map(rows.map(r=>[r.id,r.points])), ids=rows.map(r=>r.id);
  const byes=ids.length%2?[...rows].reverse().sort((a,b)=>a.byes-b.byes).map(r=>r.id):[null];
  const initial=Math.max(2,Math.floor(game.rounds.length*0.4)*2);
  for(let spread=initial;spread<=Math.max(initial,2*game.rounds.length);spread+=2){
    for(const bye of byes){
      const pool=ids.filter(id=>id!==bye);
      const preferred=new Map();
      for(let start=0;start<pool.length;){
        let end=start+1;
        while(end<pool.length&&points.get(pool[end])===points.get(pool[start]))end++;
        if((end-start)%2&&end<pool.length)end++;
        const half=(end-start)/2;
        for(let i=start;i<end;i++)preferred.set(pool[i],game.dutch?pool[start+(i-start+half)%(end-start)]:pool[start+((i-start)^1)]);
        start=end;
      }
      const pairs=pairUp(pool,(a,b)=>!h.opponent(a,b)&&Math.abs(points.get(a)-points.get(b))<=spread,
        (a,b,i,j)=>10000*Math.abs(points.get(a)-points.get(b))+(preferred.get(a)===b?0:100)+Math.abs(i-j));
      if(pairs)return pairs.map(([a,b])=>[[a],[b]]);
    }
  }
  return [];
}
// Eight players have 28 possible partnerships and 105 ways to form four pairs.
// A legal draw must leave enough disjoint sets of four pairs to finish the cycle.
function eightPlayerDraw(game, rows, history) {
  const ids = rows.map(r => r.id);
  const position = new Map(ids.map((id,i) => [id,i]));
  const edges = Array.from({length:8}, () => Array(8));
  let index = 0;
  for (let a=0;a<8;a++) for (let b=a+1;b<8;b++) {
    edges[a][b] = edges[b][a] = 1 << index++;
  }
  let remaining = (1 << 28)-1;
  const cycleStart = game.rounds.length - game.rounds.length%7;
  for (const round of game.rounds.slice(cycleStart)) {
    if (round.matches.length !== 2) return null;
    for (const m of round.matches) for (const [a,b] of m.sides) {
      const edge = edges[position.get(a)]?.[position.get(b)];
      if (!(remaining & edge)) return null;
      remaining ^= edge;
    }
  }

  const draws = [];
  function enumerate(pool, teams, mask) {
    if (!pool.length) { draws.push({teams,mask}); return; }
    const [a,...others] = pool;
    for (const b of others) {
      const edge = edges[a][b];
      if (remaining & edge) enumerate(others.filter(x => x!==b), [...teams,[a,b]], mask|edge);
    }
  }
  enumerate([0,1,2,3,4,5,6,7], [], 0);
  const possible = new Map([[0,true]]);
  function canFinish(mask) {
    if (!possible.has(mask)) {
      const firstEdge = mask & -mask;
      possible.set(mask, draws.some(d => (d.mask & firstEdge) && (d.mask & mask)===d.mask && canFinish(mask ^ d.mask)));
    }
    return possible.get(mask);
  }
  let best, bestOpposition=Infinity, bestBalance=Infinity;
  for (const draw of shuffled(draws)) {
    if (!canFinish(remaining ^ draw.mask)) continue;
    for (let opponent=1;opponent<4;opponent++) {
      const rest=draw.teams.filter((_,i)=>i!==0 && i!==opponent);
      const games=[[draw.teams[0],draw.teams[opponent]],rest];
      let opposition=0, balance=0;
      for (const [a,b] of games) {
        for (const x of a) for (const y of b) opposition+=history.opponent(ids[x],ids[y]);
        balance+=Math.abs(a[0]+a[1]-b[0]-b[1]);
      }
      if (opposition<bestOpposition || (opposition===bestOpposition && balance<bestBalance)) {
        bestOpposition=opposition; bestBalance=balance;
        best=games.map(match=>match.map(side=>side.map(i=>ids[i])));
      }
    }
  }
  return best;
}

// Each block rotates two equal groups of players. The first player of each
// group rests in the starter, so everyone rests once per block.
const partnerStarters = {
  6: [
    [[1,2],[4,5]],
    [[1,5],[2,4]],
    [[1,4],[2,5]],
  ],
  10: [
    [[1,2],[3,6],[4,8],[7,9]],
    [[1,3],[2,7],[4,6],[8,9]],
    [[1,2],[3,9],[4,6],[7,8]],
  ],
};

// Rotate consecutive active seats around an odd-sized circle. Over a full
// rotation a partnership of distance d visits every pair at that distance.
const oddStarters = {
  7: [[[0,2],[1,3]], [[0,3],[1,2]]],
  9: [[[0,7],[1,6],[2,5],[3,4]]],
  11: [[[0,3],[1,5],[2,7],[4,6]], [[0,1],[2,3],[4,5],[6,7]]]
};
// Eleven players need 33 matches. The 17th round contains the last quartet.
export const shuffleMatchCount=(n,round)=>n===11&&round%17===16?1:Math.floor(n/4);

function plannedPartners(order,round) {
  function slots(r) {
    const n=order.length;
    if(oddStarters[n]){
      const cycle=n===11?17:n*oddStarters[n].length;
      const index=r%cycle;
      const starter=oddStarters[n][Math.floor(index/n)];
      const offset=index*(n-n%4);
      return starter.slice(0,2*shuffleMatchCount(n,index)).map(pair=>pair.map(id=>(id+offset)%n));
    }
    if (order.length===12) return whist(order.map((_,i)=>i),r%11).flat();
    const half=order.length/2, block=Math.floor(r/half)%3;
    const rotate=i=>Math.floor(i/half)*half+(i+r)%half;
    return partnerStarters[order.length][block].map(side=>side.map(rotate));
  }
  // Match the existing first-round convention: adjacent entries partner up.
  const first=slots(0).flat();
  const positions=first.concat(order.map((_,i)=>i).filter(i=>!first.includes(i)));
  const players=[];
  positions.forEach((slot,i)=>{players[slot]=order[i];});
  return slots(round).map(side=>side.map(i=>players[i]));
}

// Among the possible court assignments for these fixed partnerships, prefer
// fresh opponents first and similar combined standings second.
function assignOpponents(teams,h,rank) {
  let best, lowestOpposition=Infinity, lowestImbalance=Infinity;
  function assign(pool,matches,opposition,imbalance) {
    if(!pool.length){
      if(opposition<lowestOpposition || (opposition===lowestOpposition && imbalance<lowestImbalance)){
        best=matches;lowestOpposition=opposition;lowestImbalance=imbalance;
      }
      return;
    }
    const [a,...others]=pool;
    for(const b of others){
      const encounters=a.reduce((n,x)=>n+h.opponent(x,b[0])+h.opponent(x,b[1]),0);
      const gap=Math.abs(rank.get(a[0])+rank.get(a[1])-rank.get(b[0])-rank.get(b[1]));
      assign(others.filter(side=>side!==b),[...matches,[a,b]],opposition+encounters,imbalance+gap);
    }
  }
  assign(shuffled(teams),[],0,0);
  return best;
}

export function mixed(game,rows) {
  const h=history(game), previous=game.rounds.at(-1), lastRest=new Set(previous?.rest);
  const order=new Map(rows.map((r,i)=>[r.id,i]));
  const count=rows.length-rows.length%4;
  function selectPlayers(){
    // Previous byes play first. Within tied bye counts, draw a fresh pool.
    return shuffled(rows).sort((a,b)=>Number(lastRest.has(b.id))-Number(lastRest.has(a.id))||b.byes-a.byes)
      .slice(0,count).map(row=>row.id);
  }
  if(!previous){
    const players=game.order.filter(id=>order.has(id)).slice(0,count);
    const teams=[];for(let i=0;i<count;i+=2)teams.push(players.slice(i,i+2));
    return teams.slice(0,teams.length/2).map((side,i)=>[side,teams[i+teams.length/2]]);
  }
  if (game.format==='Monster-DYP' && game.plannedPartners && !game.members) {
    return assignOpponents(plannedPartners(game.order,game.rounds.length),h,order);
  }
  if (game.format==='Monster-DYP' && rows.length===8) {
    const cycle=eightPlayerDraw(game,rows,h);
    if (cycle) return cycle;
  }
  const last=new Set(previous.matches.flatMap(m=>m.sides.filter(s=>s.length===2).map(s=>pairKey(...s))));
  let best, bestCost;
  for(let trial=0;trial<2048;trial++){
    const draw=shuffled(selectPlayers()), sides=[];
    let repeats=0,opposition=0,balance=0;
    for(let i=0;i<count;i+=4){
      const [a,b,c,d]=draw.slice(i,i+4);
      repeats+=h.partner(a,b)+h.partner(c,d);
      opposition+=Number(last.has(pairKey(a,b)))*4+Number(last.has(pairKey(c,d)))*4+
        h.opponent(a,c)+h.opponent(a,d)+h.opponent(b,c)+h.opponent(b,d);
      balance+=Math.abs(order.get(a)+order.get(b)-order.get(c)-order.get(d));
      sides.push([[a,b],[c,d]]);
    }
    if(!best||repeats<bestCost[0]||(repeats===bestCost[0]&&(opposition<bestCost[1]||(opposition===bestCost[1]&&balance<bestCost[2])))){
      best=sides;bestCost=[repeats,opposition,balance];
    }
  }
  if(bestCost[0]){
    const fresh=pairUp(shuffled(best.flat(2)),(a,b)=>!h.partner(a,b),()=>Math.random());
    if(fresh){
      best=[];
      while(fresh.length){
        const left=fresh.shift();
        const cost=side=>left.reduce((sum,id)=>sum+side.reduce((v,j)=>v+h.opponent(id,j),0),0);
        fresh.sort((a,b)=>cost(a)-cost(b));
        best.push([left,fresh.shift()]);
      }
    }
  }
  return best;
}
