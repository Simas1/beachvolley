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
