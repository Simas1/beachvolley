import {formats,rotating,create,standings,advance,saveScore,suggestedRounds,tournamentWaves} from './engine.mjs';
const $ = id => document.getElementById(id);
const app = $('app'), key='beachvolley.session.v1';
let lang='en', game=null, draft={format:formats[0],title:'',names:'',courts:1,rounds:5,target:21,minutes:15};
let suggestedFor = 0;
let tab='matches', round=0, ready=false, storageOK=true;
try { lang=sessionStorage.getItem('bv.lang') || 'en'; game=JSON.parse(sessionStorage.getItem(key)); round=game ? game.rounds.length-1 : 0; } catch { game=null; }
const t=(en,lt)=>lang==='lt'?lt:en;
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const desc=()=>[t('Rotate partners by current ranking.','Poros sudaromos pagal žaidėjų reitingą.'),t('Every team meets every other team.','Kiekviena komanda žaidžia su visomis kitomis.'),t('Pair teams by their standings.','Komandos poruojamos pagal rezultatus.'),t('Winners advance to the final.','Laimėtojai patenka į kitą etapą.')];
const nameOf=format=>({'Round Robin':t('Round Robin','Ratų sistema'),Swiss:t('Swiss','Šveicariška sistema'),Knockout:t('Knockout','Atkrintamosios')}[format]||format);
function persist(){try{if(game)sessionStorage.setItem(key,JSON.stringify(game));else sessionStorage.removeItem(key);storageOK=true;}catch{storageOK=false;}status();}
function status(){$('status').textContent=!storageOK?t('Session memory only · keep this page open','Laikina atmintis · neužverkite puslapio'):ready?t('Available offline','Veikia be interneto'):t('On this device','Šiame įrenginyje');}
function modal(html){$('info').innerHTML=html;$('dialog').showModal();}
function hero(title,sub){return '<div class="hero"><div><h1>'+esc(title)+'</h1><p>'+esc(sub)+'</p></div><div class="court" aria-hidden="true"></div></div>';}
function setup(){
  const players=rotating(draft.format);
  const number=(id,label,max)=>'<label>'+label+'<input id="'+id+'" type="number" inputmode="numeric" min="1" max="'+max+'" required value="'+esc(draft[id])+'"></label>';
  app.innerHTML=hero(t('Tournament desk','Turnyrų centras'),t('Beach volleyball · Session setup','Paplūdimio tinklinis · Turnyro kūrimas'))+
  '<form id="setup"><div class="layout"><section class="panel"><h2>'+t('Choose a format','Pasirinkite formatą')+'</h2><div class="formats">'+formats.map((f,i)=>'<button type="button" class="format" data-format="'+f+'" aria-pressed="'+(draft.format===f)+'"><span class="dot"></span><span>'+nameOf(f)+'<small>'+desc()[i]+'</small></span></button>').join('')+'</div></section><section class="panel"><h2>'+t('Session details','Turnyro duomenys')+'</h2><label>'+t('Tournament name','Turnyro pavadinimas')+'<input id="title" maxlength="64" placeholder="'+t('Beach session','Paplūdimio turnyras')+'" value="'+esc(draft.title)+'"></label><label>'+(players?t('Players','Žaidėjai'):t('Teams','Komandos'))+'<small>'+(players?t('One player per line · 4–64 players','Po žaidėją eilutėje · 4–64 žaidėjai'):t('One fixed pair per line · 2–64 teams','Po porą eilutėje · 2–64 komandos'))+'</small><textarea rows="4" id="names" required>'+esc(draft.names)+'</textarea></label><div class="fields">'+('<label>'+t('Courts','Aikštelės')+'<select id="courts"></select></label>')+(['Round Robin','Knockout'].includes(draft.format)?'':number('rounds',t('Number of rounds','Ratų skaičius'),players ? 64 : 32))+number('target',t('Set target (win by 2)','Seto taškai (persvara 2)'),99)+number('minutes',t('Minutes per match','Minutės rungtynėms'),240)+'</div>'+(['Round Robin','Knockout'].includes(draft.format)?'':'<small>'+t('Each round is a new set of matches.','Kiekviename rate sudaromos naujos rungtynės.')+'</small>')+'<p id="court-preview" class="capacity" role="status" hidden></p><p id="plan" aria-live="polite"></p><p id="error" class="error" role="alert"></p><button class="primary">'+t('Start tournament →','Pradėti turnyrą →')+'</button></section></div></form>';
  updateCourtOptions();
  updateCourtPreview();
  $('setup').oninput = event => {
    readDraft();
    if (event.target.id === 'names') updateCourtOptions();
    if (['courts', 'names', 'minutes', 'rounds'].includes(event.target.id)) updateCourtPreview();
  };
  app.querySelectorAll('[data-format]').forEach(btn=>btn.onclick=()=>{readDraft();if(draft.format!==btn.dataset.format){suggestedFor=0;draft.rounds=5;}draft.format=btn.dataset.format;setup();app.querySelector('[aria-pressed=true]').focus();});
  $('setup').onsubmit=e=>{e.preventDefault();readDraft();try{game=create({...draft,title:draft.title||t('Beach session','Paplūdimio turnyras'),names:rosterNames()});round=0;tab='matches';persist();render();window.scrollTo(0,0);}catch{$('error').textContent=t('Check the roster size and use unique names up to 48 characters each.','Patikrinkite dalyvių skaičių. Vardai turi būti unikalūs, iki 48 simbolių.');}};
}
function rosterNames() {
  return draft.names.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}
function updateCourtOptions() {
  const selector = $('courts');
  const perCourt = rotating(draft.format) ? 4 : 2;
  const count = new Set(rosterNames().map(name => name.toLowerCase())).size;
  const maximum = Math.min(16, Math.floor(count / perCourt));
  selector.disabled = maximum === 0;
  if (!maximum) {
    draft.courts = 0;
    selector.replaceChildren(new Option('—', '0'));
    return;
  }
  draft.courts = Math.max(1, Math.min(draft.courts, maximum));
  const options = Array.from({length:maximum}, (_, index) => new Option(String(index + 1), String(index + 1)));
  selector.replaceChildren(...options);
  selector.value = String(draft.courts);
}
function updateCourtPreview() {
  const preview = $('court-preview');
  const names = rosterNames();
  const players = rotating(draft.format);
  let session;
  $('plan').textContent = '';
  try {
    // Only the format, roster and court count affect the opening wave.
    session = create({...draft, names, rounds:1, target:21});
  } catch {
    preview.hidden = true;
    preview.textContent = '';
    return;
  }
  const courts = session.rounds[0].matches.filter(match => match.wave === 1).length;
  const resting = names.length - courts * (players ? 4 : 2);
  const plural = new Intl.PluralRules('lt');
  function noun(count, one, few, other) {
    return ({one, few})[plural.select(count)] || other;
  }
  const courtText = t(courts + (courts === 1 ? ' court in use' : ' courts in use'),
    'Naudojama: ' + courts + ' ' + noun(courts, 'aikštelė', 'aikštelės', 'aikštelių'));
  const entry = players ? t(resting === 1 ? 'player' : 'players', noun(resting,'žaidėjas','žaidėjai','žaidėjų'))
    : t(resting === 1 ? 'team' : 'teams', noun(resting,'komanda','komandos','komandų'));
  preview.hidden = false;
  preview.textContent = t('Wave 1', '1 pamaina') + ' · ' + courtText + ' · ' +
    t(resting + ' ' + entry + ' resting', 'Ilsisi: ' + resting + ' ' + entry);
  const details = [];
  if (draft.format === 'Mexicano') {
    const recommended = suggestedRounds(names.length);
    if (suggestedFor !== names.length) {
      suggestedFor = names.length;
      draft.rounds = recommended;
      $('rounds').value = recommended;
    }
    const slots = session.rounds[0].matches.length * 4;
    details.push(t('Suggested rounds', 'Siūlomas ratų skaičius') + ' · ' + recommended);
    if ($('rounds').validity.valid) {
      const average = slots * draft.rounds / names.length;
      const games = Number.isInteger(average) ? average : Math.floor(average)+'–'+Math.ceil(average);
      details.push(t('Matches per player','Rungtynių vienam žaidėjui')+' · '+games);
    }
  }
  if ((!$('rounds') || $('rounds').validity.valid) && $('minutes').validity.valid) {
    if ($('rounds')) session.limit = draft.rounds;
    const duration = tournamentWaves(session) * draft.minutes;
    details.push(t('Estimated playing time','Numatoma žaidimo trukmė')+' · ≈ '+duration+' min');
  }
  $('plan').textContent = details.join('  /  ');

}
function readDraft(){for(const id of ['title','names','courts','rounds','target','minutes'])if($(id))draft[id]=['title','names'].includes(id)?$(id).value:Number($(id).value);}
const sideName=side=>side.map(id=>game.names[id]).join(' / ');
const courtLabel=m=>t('Wave','Pamaina')+' '+m.wave+' · '+t('Court','Aikštelė')+' '+m.court;
function ranking(){
  return '<h2>'+t('Standings','Lentelė')+'</h2><p>'+rule()+'</p><div class="board"><table><thead><tr>'+['#',rotating(game.format)?t('Player','Žaidėjas'):t('Team','Komanda'),t('Played','Žaista'),t('Wins','Perg.'),'+/−',t('Pts','Tšk.')].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+standings(game).map((r,i)=>'<tr>'+[i+1,esc(r.name),r.played,r.wins,r.diff,r.points].map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function rule(){
  if(rotating(game.format)) return t('Ranked by points scored, then wins and point difference.','Pagal pelnytus taškus, pergales ir taškų skirtumą.');
  if(game.format==='Knockout')return t('Ranked by stage reached, then wins and point difference.','Pagal pasiektą etapą, pergales ir taškų skirtumą.');
  return t('Ranked by wins, then point difference and points scored.','Pagal pergales, taškų skirtumą ir pelnytus taškus.')+(game.format==='Swiss'?t(' Each bye adds one ranking win.',' Laisvas ratas reitingui prideda vieną pergalę.'):'');
}
function scoreRule() {
  return t('Play to '+game.target+'. Finish as soon as one side reaches the target and leads by at least 2.',
    'Žaiskite iki '+game.target+' taškų. Setas baigiasi vos komandai pasiekus šią ribą ir pirmaujant bent 2 taškais.');
}
function matches(){
  const r=game.rounds[round], current=round===game.rounds.length-1, done=r.matches.every(m=>m.score);
  const alert=scoreRule();
  return '<label>'+t('Schedule','Tvarkaraštis')+'<select id="round">'+game.rounds.map((_,i)=>'<option value="'+i+'" '+(round===i?'selected':'')+'>'+t('Round','Ratas')+' '+(i+1)+' / '+game.limit+'</option>').join('')+'</select></label><small>'+esc(alert)+'</small>'+r.matches.map((m,i)=>'<div class="match"><p class="meta">'+courtLabel(m)+'</p><form data-score="'+i+'">'+m.sides.map((side,j)=>'<label>'+esc(sideName(side))+'<input type="number" aria-label="'+esc(sideName(side))+'" min="0" inputmode="numeric" required '+(current?'':'readonly')+' value="'+(m.score?.[j]??'')+'"></label>').join('')+(current?'<button>'+(m.score?t('Update score','Keisti rezultatą'):t('Save score','Įrašyti rezultatą'))+'</button>':'')+'<p class="error" role="alert"></p></form></div>').join('')+(r.rest.length?'<p>'+t('Resting this round','Šį ratą ilsisi')+' · '+esc(r.rest.map(id => game.names[id]).join(', '))+'</p>':'')+(current&&done?(round+1<game.limit?'<button id="next" class="primary">'+t('Start next round →','Pradėti kitą ratą →')+'</button>':'<p class="meta">'+t('Tournament complete','Turnyras baigtas')+' · '+esc(standings(game)[0].name)+'</p>'):'');
}
function dashboard(){
  app.innerHTML=hero(game.title,nameOf(game.format)+' · '+game.names.length+' '+(rotating(game.format)?t('players','žaid.'):t('teams','kom.'))+' · '+game.courts+' '+t(game.courts===1?'court':'courts','aikšt.'))+'<div class="tabs">'+['matches','standings'].map((v,i)=>'<button data-tab="'+v+'" aria-pressed="'+(tab===v)+'">'+(i?t('Standings','Lentelė'):t('Matches','Rungtynės'))+'</button>').join('')+'</div><div class="panel">'+(tab==='matches'?matches():ranking())+'</div><div class="actions"><button id="share">'+t('Export snapshot','Eksportuoti suvestinę')+'</button><button id="reset">'+t('End session','Užbaigti sesiją')+'</button></div>';
  app.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;dashboard();});
  if($('round'))$('round').onchange=e=>{round=Number(e.target.value);dashboard();};
  app.querySelectorAll('[data-score]').forEach(f=>f.onsubmit=e=>{e.preventDefault();try{saveScore(game,Number(f.dataset.score),Array.from(f.querySelectorAll('input'),x=>x.valueAsNumber));persist();dashboard();}catch{f.querySelector('[role=alert]').textContent=scoreRule();}});
  if($('next'))$('next').onclick=()=>{advance(game);round++;persist();dashboard();};
  $('reset').onclick=()=>{modal('<h2>'+t('End session?','Užbaigti sesiją?')+'</h2><p>'+t('The roster, matches and scores will be cleared from this session.','Bus pašalinti šios sesijos dalyviai, rungtynės ir rezultatai.')+'</p><button id="clear" class="primary">'+t('End and clear','Užbaigti ir išvalyti')+'</button>');$('clear').onclick=()=>{game=null;draft.names='';draft.title='';persist();$('dialog').close();render();};};
  $('share').onclick=exportSnapshot;
}
function exportSnapshot(){
  const lines=[game.title,nameOf(game.format),new Date().toLocaleString(lang),'',t('Standings','Lentelė'),rule()];
  standings(game).forEach((r,i)=>lines.push((i+1)+'. '+r.name+' · '+r.wins+' '+t('wins','perg.')+' · '+r.points+' '+t('points','tšk.')+' · Δ '+r.diff));
  game.rounds.forEach((r,i)=>{lines.push('',t('Round','Ratas')+' '+(i+1));r.matches.forEach(m=>lines.push(courtLabel(m)+' | '+m.sides.map(sideName).join(' vs ')+' | '+(m.score?.join(' – ')||'—')));if(r.rest.length)lines.push(t('Resting this round','Šį ratą ilsisi')+' · '+r.rest.map(id => game.names[id]).join(', '));});
  const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='BeachVolley.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function render(){document.documentElement.lang=lang;$('lang').textContent=lang==='en'?'LT':'EN';game?dashboard():setup();status();}
$('lang').onclick=()=>{lang=lang==='en'?'lt':'en';try{sessionStorage.setItem('bv.lang',lang);}catch{}render();};
$('help').onclick=()=>modal('<h2>'+t('Courtside guide','Trumpa atmintinė')+'</h2><p>'+t('Keep this tab open during play. Scores survive a refresh. End session clears the tournament. Export a snapshot to share a copy of the results.','Žaisdami laikykite kortelę atvertą. Atnaujinus puslapį rezultatai išlieka. Užbaigus sesiją turnyras išvalomas. Rezultatais galite dalytis eksportavę suvestinę.')+'</p><p>'+t('On iPhone, use Safari → Share → Add to Home Screen. On Android, choose Install app in the browser menu. Open once online and wait for “Available offline”.','„iPhone“: „Safari“ → Dalytis → Į pradžios ekraną. „Android“ naršyklės meniu pasirinkite diegimą. Pirmą kartą prisijunkite prie interneto ir palaukite užrašo „Veikia be interneto“.')+'</p>');
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{ready=true;status();}).catch(()=>{});
