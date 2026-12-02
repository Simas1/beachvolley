export const formats = ['Mexicano','Round Robin','Swiss','Knockout'];
export const rotating = format => ['Americano','Mexicano'].includes(format);

// A full cycle distributes all available player slots evenly across the roster.
export function suggestedRounds(players) {
  const slots = players - players % 4;
  for (let rounds = 3; rounds <= 64; rounds++) {
    if ((rounds * slots) % players === 0) return rounds;
  }
}

export function tournamentWaves(game) {
  const first = game.rounds[0].matches.length;
  const waves = matches => Math.ceil(matches / game.courts);
  if (game.format !== 'Knockout') return game.limit * waves(first);
  let total = waves(first);
  for (let matches = 2 ** (game.limit - 2); matches >= 1; matches /= 2) total += waves(matches);
  return total;
}

export function create({title, format, names, courts, rounds, target}) {
  const minimum = rotating(format) ? 4 : 2;
  const integer = (value,min,max) => Number.isInteger(value) && value >= min && value <= max;
  if (!formats.includes(format) || !Array.isArray(names) || !integer(names.length,minimum,64)
      || names.some(n => typeof n !== 'string' || !n.trim() || n.length > 48)
      || new Set(names.map(n => n.trim().toLowerCase())).size !== names.length
      || !integer(courts,1,16) || !integer(rounds,1,format === 'Mexicano' ? 64 : 32) || !integer(target,1,99)) throw Error('setup');
  const limit = format === 'Round Robin' ? names.length - (names.length % 2 === 0 ? 1 : 0)
    : format === 'Knockout' ? Math.ceil(Math.log2(names.length)) : rounds;
  const s = {title:title.trim().slice(0,64),format,names,courts,limit,target,rounds:[]};
  advance(s);
  return s;
}

export function standings(s) {
  const rows = s.names.map((name,id) => ({id,name,played:0,wins:0,points:0,diff:0,byes:0,stage:0}));
  for (const [r, round] of s.rounds.entries()) {
    for (const id of round.rest) {
      rows[id].byes++;
      if (s.format === 'Knockout') rows[id].stage = r+1;
    }
    for (const {sides,score} of round.matches) {
      if (!score) continue;
      sides.forEach((side,i) => side.forEach(id => {
        const row = rows[id], delta = score[i]-score[1-i];
        row.played++; row.points += score[i]; row.diff += delta;
        if (delta > 0) { row.wins++; row.stage = r+1; }
      }));
    }
  }
  const swiss = row => row.wins + (s.format === 'Swiss' ? row.byes : 0);
  return rows.sort((a,b) => (s.format === 'Knockout' && b.stage-a.stage)
    || (rotating(s.format) && b.points-a.points) || swiss(b)-swiss(a)
    || b.diff-a.diff || b.points-a.points || a.id-b.id);
}

function meetings(s,a,b,partners) {
  let total = 0;
  for (const round of s.rounds) for (const {sides} of round.matches) {
    const i = sides.findIndex(side => side.includes(a));
    if (i !== -1 && sides[partners ? i : 1-i].includes(b)) total++;
  }
  return total;
}

function rotatePlayers(s,rows) {
  // Seat the most-rested players first. Mexicano groups nearby ranks.
  rows.sort((a,b) => b.byes-a.byes);
  const pool = rows.splice(0,rows.length-rows.length%4).map(row => row.id);
  if (s.format === 'Mexicano') {
    const order = standings(s).map(row => row.id);
    pool.sort((a,b) => order.indexOf(a)-order.indexOf(b));
  }
  const sides = [];
  while (pool.length) {
    const a = pool.shift();
    const group = s.format === 'Mexicano' ? pool.splice(0,3) : pool;
    function take(cost) {
      let best = 0;
      for (let i=1;i<group.length;i++) if (cost(group[i]) < cost(group[best])) best=i;
      return group.splice(best,1)[0];
    }
    const b = take(id => meetings(s,a,id,true));
    const c = take(id => meetings(s,a,id,false)+meetings(s,b,id,false));
    const d = take(id => 4*meetings(s,c,id,true)+meetings(s,a,id,false)+meetings(s,b,id,false));
    sides.push([[a,b],[c,d]]);
  }
  return {sides,rest:rows.map(row => row.id)};
}

export function advance(s) {
  const r = s.rounds.length, previous = s.rounds.at(-1);
  if (r >= s.limit || previous?.matches.some(m => !m.score)) throw Error('round');
  let sides = [], rest = [];
  const rows = standings(s);
  if (rotating(s.format)) ({sides,rest} = rotatePlayers(s,rows));
  else if (s.format === 'Round Robin') {
    const ring = s.names.map((_,i) => i);
    if (ring.length%2) ring.push(null);
    for (let i=0;i<r;i++) ring.splice(1,0,ring.pop());
    for (let i=0;i<ring.length/2;i++) {
      const pair = [ring[i],ring.at(-1-i)];
      if (pair.includes(null)) rest.push(pair.find(id => id !== null));
      else sides.push(pair.map(id => [id]));
    }
  } else if (s.format === 'Knockout') {
    const pool = previous ? [...previous.rest,...previous.matches.map(m => m.sides[Number(m.score[1]>m.score[0])][0])] : rows.map(row=>row.id);
    if (!r) rest = pool.splice(0,2**s.limit-pool.length);
    while (pool.length) sides.push([[pool.shift()],[pool.pop()]]);
  } else {
    if (rows.length%2) {
      const fewest = Math.min(...rows.map(row => row.byes));
      const bye = rows.findLastIndex(row=>row.byes===fewest);
      rest.push(rows.splice(bye,1)[0].id);
    }
    while (rows.length) {
      const a = rows.shift();
      let best = 0;
      for (let i=1;i<rows.length;i++) if (meetings(s,a.id,rows[i].id,false)<meetings(s,a.id,rows[best].id,false)) best=i;
      sides.push([[a.id],[rows.splice(best,1)[0].id]]);
    }
  }
  s.rounds.push({rest,matches:sides.map((sides,i)=>({sides,court:i%s.courts+1,wave:Math.floor(i/s.courts)+1,score:null}))});
}

export function winningScore(target,lowerScore) {
  return Math.max(target, lowerScore + 2);
}

export function saveScore(s,index,score) {
  if (!Array.isArray(score) || score.length !== 2 || score.some(n => !Number.isSafeInteger(n) || n < 0)) throw Error('score');
  const winner = Math.max(...score);
  const loser = Math.min(...score);
  // Play stops at the first rally that reaches the target with a two-point lead.
  if (winner !== winningScore(s.target, loser)) throw Error('score');
  s.rounds.at(-1).matches[index].score = [...score];
}
