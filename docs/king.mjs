// The opening order is also the final tiebreaker for an otherwise exact tie.
export const kingFormat='King of the Court';

function newRound(order){
  return {order:[...order],rallies:[],started:null,ended:false};
}
export function kingResults(round){
  const queue=[...round.order];
  const points=new Map(queue.map(id=>[id,0]));
  const streaks=new Map(points);
  let streak=0;
  for(const kingWon of round.rallies){
    if(kingWon){
      const king=queue[0];
      points.set(king,points.get(king)+1);
      streaks.set(king,Math.max(streaks.get(king),++streak));
      queue.push(queue.splice(1,1)[0]);
    }else{
      queue.push(queue.shift());
      streak=0;
    }
  }
  const ranking=[...round.order].sort((a,b)=>points.get(b)-points.get(a)||streaks.get(b)-streaks.get(a));
  return {queue,points,streaks,ranking};
}
export function initKing(game){
  if(game.courts!==1||game.names.length>5||!Number.isInteger(game.minutes)||game.minutes<1||game.minutes>240)throw Error('kingSetup');
  game.limit=Math.max(1,game.names.length-2);
  game.rounds=[newRound(game.order)];
  return game;
}
export function kingAction(game,action,now=Date.now()){
  const round=game.rounds.at(-1);
  if(action==='undo' && round.rallies.length){
    round.ended=false;
    round.rallies.pop();
    return;
  }
  if(round.ended){
    if(action==='next'&&game.rounds.length<game.limit)game.rounds.push(newRound(kingResults(round).ranking.slice(0,-1)));
    return;
  }
  if(round.started===null){
    if(action==='start')round.started=now;
    return;
  }
  const expired=now>=round.started+game.minutes*60000;
  if(action==='finish'&&expired){round.ended=true;return;}
  if(action!=='king'&&action!=='challenger')return;
  round.rallies.push(action==='king');
  const final=game.rounds.length===game.limit;
  if(expired||(final&&action==='king'&&Math.max(...kingResults(round).points.values())>=game.target))round.ended=true;
}
export function kingStandings(game){
  const rows=new Map();
  game.rounds.forEach((round,index)=>{
    const {ranking,points,streaks}=kingResults(round);
    ranking.forEach((id,place)=>rows.set(id,{id,name:game.names[id],points:points.get(id),streak:streaks.get(id),round:index+1,place:place+1}));
  });
  return [...rows.values()].sort((a,b)=>b.round-a.round||a.place-b.place);
}
