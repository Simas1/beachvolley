import {advance, circle} from './engine.mjs';

// Keep the next draw stable across tabs and reloads while the organizer can
// still correct scores, change the roster, or choose a playoff instead.
export function prepareNextRound(game) {
  delete game.nextDraw;
  if (!game.limit || game.rounds.length >= game.limit ||
      !game.rounds.at(-1).matches.every(m => m.score)) return;
  if (game.format === 'Monster-DYP' && game.order.filter(id => !game.members?.[id]?.status).length < 4) return;
  const preview = {...game, rounds:game.rounds.slice()};
  advance(preview);
  if (preview.rounds.length > game.rounds.length) game.nextDraw = preview.rounds.at(-1);
  else game.limit = preview.limit; // Swiss has exhausted its legal pairings.
}

export function overviewRounds(game) {
  const rounds = game.rounds.map(r => r.matches);
  if (game.nextDraw) rounds.push(game.nextDraw.matches);
  const results = new Map(game.rounds.flatMap(r => r.matches.map(m => [m.node,m])));
  function resolve(ref) {
    if (ref.entry) return ref.entry;
    const match = results.get(ref.id);
    if (!match?.score) return null;
    const winner = Number(match.score[1] > match.score[0]);
    return match.sides[ref.side === 'winner' ? winner : 1-winner];
  }
  for (let r = rounds.length; r < game.limit; r++) {
    let matches;
    if (game.tree) {
      matches = game.tree.flatMap((node,id) => {
        if (node.depth !== r+1) return [];
        const a = resolve(node.a), b = resolve(node.b);
        const sides = node.split ? (a && b ? [[a[0],b[0]],[a[1],b[1]]] : [null,null]) : [a,b];
        return [{node:id,sides}];
      });
    } else if (game.format === 'Rounds') {
      matches = (game.groups || [game.order]).flatMap(group =>
        r < group.length-1+group.length%2 ? circle(group,r).map(sides => ({sides})) : []);
    } else {
      const count = game.format === 'Monster-DYP'
        ? Math.floor(game.order.filter(id => !game.members?.[id]?.status).length/4)
        : game.format === 'Swiss System' ? Math.floor(game.order.length/2) : rounds[0].length;
      matches = Array.from({length:count}, () => ({sides:[null,null]}));
    }
    rounds.push(matches.map((m,i) => ({...m,court:i%game.courts+1,wave:1+Math.floor(i/game.courts)})));
  }
  return rounds;
}

// Estimate playing time from unfinished matches, including matches in play.
// Each parallel wave ends when its last occupied court finishes.
export function remainingMinutes(game,columns){
  const minutes=game.minutes??15, extra=game.extraMinutes??0;
  const duration=count=>count?minutes+(count>1?extra:0):0;
  if(game.format==='Monster-DYP'&&game.shuffleScheduled){
    const pending=columns.flat().filter(m=>!m.score);
    let wave=pending.filter(m=>m.onCourt);
    const waiting=pending.filter(m=>!m.onCourt);
    let total=0;
    while(wave.length||waiting.length){
      const busy=new Set(wave.flatMap(m=>m.sides.flat()));
      for(let i=0;i<waiting.length&&wave.length<game.courts;){
        const players=waiting[i].sides.flat().filter(id=>id!=null);
        if(players.some(id=>busy.has(id))){i++;continue;}
        wave.push(waiting.splice(i,1)[0]);
        for(const id of players)busy.add(id);
      }
      total+=duration(wave.length);
      wave=[];
    }
    return total;
  }
  let total=0;
  for(const matches of columns){
    const waves=new Map();
    for(const match of matches){
      if(!match.score)waves.set(match.wave,(waves.get(match.wave)||0)+1);
    }
    for(const count of waves.values())total+=duration(count);
  }
  return total;
}
