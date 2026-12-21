// Scheduling and statistics use the real start/save times, independent of the
// round a match was drawn in. Sessions from before timing have gaps.
export const breakMillis = game => (game.minutes ?? 15) * 30000;
export const duration = m => Number.isFinite(m.startedAt) && Number.isFinite(m.finishedAt)
  ? Math.max(0, m.finishedAt - m.startedAt) : null;

export function fairness(game) {
  const rows = game.names.map((name,id) => ({
    id, name, played:0, partners:new Map(), history:[], playMs:0, restMs:0, breaks:0,
    streak:0, longest:0, lastFinish:null, timed:0
  }));
  const saved = game.rounds.flatMap((r,i) => r.matches.filter(m => m.score)
    .map(match => ({match,round:r.originalNumber ?? i+1})))
    .sort((a,b) => (a.match.startedAt ?? -1) - (b.match.startedAt ?? -1));
  for (const {match,round} of saved) {
    const elapsed = duration(match);
    for (const side of match.sides) for (const id of side) {
      const row = rows[id], partner = side.find(p => p !== id);
      row.played++;
      row.partners.set(partner, (row.partners.get(partner) ?? 0) + 1);
      if (elapsed === null) continue;
      row.timed++;
      row.playMs += elapsed;
      const gap = row.lastFinish === null ? null : Math.max(0, match.startedAt - row.lastFinish);
      row.history.push({round,partner,elapsed,gap});
      if (gap !== null) {
        row.restMs += gap;
        row.breaks++;
        if (gap >= breakMillis(game)) row.streak = 0;
      }
      row.lastFinish = match.finishedAt;
      row.longest = Math.max(row.longest, ++row.streak);
    }
  }
  const active = game.order.filter(id => !game.members?.[id]?.status);
  for (const row of rows) {
    row.repeats = [...row.partners].filter(([,n]) => n > 1);
    row.missing = active.filter(id => id !== row.id && !row.partners.has(id));
  }
  return rows;
}

// Reserve disjoint matches for free courts, including when two buttons are
// visible at once. Rank at the last court event so the displayed pairs stay
// stable even if the organizer waits before pressing Start now.
export function shuffleDesk(game, preview=false) {
  const slots = game.rounds.flatMap((r,round) => r.matches.map((match,index) =>
    ({match,round,index,ids:match.sides.flat()})));
  const active = slots.filter(s => s.match.onCourt && !s.match.score);
  const playing = new Set(active.flatMap(s => s.ids));
  const reserved = new Set(playing);
  const waiting = slots.filter(s => !s.match.onCourt && !s.match.score &&
    s.ids.every(id => !game.members?.[id]?.status));
  const rows = fairness(game);
  const now = Math.max(0,...slots.map(s => s.match.finishedAt ?? 0));
  const first = Math.min(now,...slots.map(s => s.match.startedAt ?? now));
  const penalty = rows.map(r => {
    const gap = now - (r.lastFinish ?? 0);
    return r.lastFinish !== null && gap < breakMillis(game) ? r.streak : 0;
  });
  // Prefer avoiding a fourth quick game, then the longest-waiting
  // players. Keep the published order for equally rested lineups.
  function choose(busy) {
    let best, risk = Infinity, wait = -1;
    for (const slot of waiting) {
      if (slot.ids.some(id => busy.has(id))) continue;
      let cost = 0, rest = 0;
      for (const id of slot.ids) {
        if (penalty[id] >= 3) cost += 10 * (penalty[id] - 2);
        else if (penalty[id] === 2) cost++;
        rest += rows[id].played === 0 ? now - first + 1 : now - (rows[id].lastFinish ?? now);
      }
      if (cost < risk || (cost === risk && rest > wait)) {
        best = slot; risk = cost; wait = rest;
      }
    }
    return best;
  }
  const courts = Array.from({length:game.courts},(_,i) => {
    const court = i+1, live = active.find(s => s.match.onCourt === court);
    const next = live ? null : choose(reserved);
    if (next) next.ids.forEach(id => reserved.add(id));
    return {court,live,next:next ? {...next,court} : null};
  });
  // A single shared preview cannot promise which court will finish first.
  let upcoming = null;
  if (preview && active.length) {
    // When fewer than four players are resting, also show a tentative
    // lineup that depends on a live match, without reserving those players.
    const queued = new Set(courts.flatMap(c => c.next?.ids ?? []));
    upcoming = choose(reserved) ?? choose(queued);
    if (upcoming) upcoming = {...upcoming, waitingFor:active
      .filter(s => s.ids.some(id => upcoming.ids.includes(id))).map(s => s.match.onCourt)};
  }
  return {courts,playing,upcoming,rows};
}
