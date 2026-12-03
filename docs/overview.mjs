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
