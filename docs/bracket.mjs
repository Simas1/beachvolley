// References point to a preceding match result. Empty bracket slots advance as byes.
export function bracket(entries, double, remix=false, bronze=false) {
  const games=[];
  function match(a,b,label,split=false){
    if(!a||!b)return {winner:a||b,loser:null};
    const depth=1+Math.max(a.depth||0,b.depth||0);
    const id=games.length;
    games.push({a,b,depth,label,split});
    return {winner:{id,side:'winner',depth},loser:{id,side:'loser',depth}};
  }
  let seeds=[0,1];
  while(seeds.length<entries.length){
    const size=seeds.length*2;
    seeds=seeds.flatMap(i=>[i,size-1-i]);
  }
  let semifinalLosers=[];
  let upper=seeds.map(i=>entries[i]?{entry:entries[i]}:null), lower=[], first=true;
  function play(list,label,split=false){
    const results=[];
    for(let i=0;i<list.length;i+=2)results.push(match(list[i],list[i+1],label,split));
    return results;
  }
  while(upper.length>1){
    const results=play(upper,'upper',remix&&!first);
    if(!double&&upper.length===4)semifinalLosers=results.map(m=>m.loser);
    upper=results.map(r=>r.winner);
    if(double){
      const dropped=results.map(r=>r.loser);
      if(first)lower=dropped;
      else{
        lower=play(lower,'lower').map(r=>r.winner);
        lower=lower.map((survivor,i)=>match(survivor,dropped[dropped.length-1-i],'lower').winner);
      }
    }
    first=false;
  }
  if(bronze&&semifinalLosers.length===2&&semifinalLosers.every(Boolean))match(...semifinalLosers,'bronze',remix);
  if(double)match(upper[0],lower[0],'final');
  return games;
}
export function bracketDraw(game,depth) {
  const results=new Map();
  for(const round of game.rounds)for(const m of round.matches)if(m.score)results.set(m.node,m);
  const resolve=ref=>{
    if(ref.entry)return ref.entry;
    const m=results.get(ref.id), winner=Number(m.score[1]>m.score[0]);
    return m.sides[ref.side==='winner'?winner:1-winner];
  };
  return game.tree.flatMap((node,id)=>{
    if(node.depth!==depth)return [];
    const a=resolve(node.a),b=resolve(node.b);
    return [{node:id,sides:node.split?[[a[0],b[0]],[a[1],b[1]]]:[a,b]}];
  });
}
