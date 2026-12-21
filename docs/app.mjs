import {kingFormat,kingResults,kingAction,kingStandings} from './king.mjs';
import {whistSizes} from './whist.mjs';
import {manualFormats,formatInstructions,courtTiming} from './manual.mjs';
import {overviewRounds, prepareNextRound, remainingMinutes} from './overview.mjs';
import {modes,formatGroups} from './modes.mjs';
import {fairness,breakMillis,duration,shuffleDesk} from './shuffle.mjs';
import {startShuffleTournament,coverageRounds,startShuffleMatch,formats,knockout,playoffs,eligibleStandings,qualifyingReady,startPlayoff,complete,checkIn,rotating,create,standings,advance,saveScore,matchCredit,correctedResult,planShuffle,shuffleScheduled,winningScore,suggestedRounds,courtWaves} from './engine.mjs';
const $ = id => document.getElementById(id);
const app = $('app'), key='beachvolley.session.v1';
let lang='en', game=null, draft={format:formats[0],title:'',names:'',courts:1,rounds:5,target:21,minutes:15,kingMinutes:15,kingTarget:15,extraMinutes:0,lives:3,shuffle:true,dutch:false,fixed:false,groups:1,solo:false,byeRating:false,bronze:false};
const rosterKey='beachvolley.saved-roster.v1';
let savedRoster='';
try { savedRoster=localStorage.getItem(rosterKey)||''; } catch {}
draft.names=savedRoster;
let suggestedFor = 0;
let shufflePreview=null;
let tab='matches', round=0, ready=false, storageOK=true;
try { lang=sessionStorage.getItem('bv.lang') || 'en'; game=JSON.parse(sessionStorage.getItem(key)); round=game ? game.rounds.length-1 : 0; if(game?.version&&(game.format==='Monster-DYP'||['Round Robin','Whist'].includes(game.format))){const open=game.rounds.findIndex(r=>r.matches.some(m=>!m.score));if(open>=0)round=open;} } catch { game=null; }
const t=(en,lt)=>lang==='lt'?lt:en;
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const modeKey=format=>format==='Rounds'?'Round Robin':format;
const nameOf=format=>modes[modeKey(format)]?.name[lang] || format;
const playoffTiming={
  'Monster-DYP':[
    'After saving at least one score, you can start playoffs whenever all courts are free. All saved results count, even from unfinished rounds. Any unplayed matches are skipped.',
    'Įrašę bent vienų rungtynių rezultatą, atkrintamąsias galite pradėti, kai visos aikštelės laisvos. Įskaitomi visi įrašyti rezultatai, net ir iš nebaigtų ratų. Nesužaistos rungtynės praleidžiamos.'],
  Whist:[
    'Finish the full partner rotation and save every score before starting playoffs.',
    'Prieš pradėdami atkrintamąsias sužaiskite visus porininkų rotacijos ratus ir įrašykite visus rezultatus.'],
  'Round Robin':[
    'With “Play every team”, finish all group matches first. With “Choose number of rounds”, you can switch to playoffs after any completed round, before starting the next.',
    'Pasirinkę „Žaisti su visomis komandomis“, pirmiausia sužaiskite visas grupių rungtynes. Pasirinkę „Pasirinkti ratų skaičių“, atkrintamąsias galite pradėti po bet kurio užbaigto rato, kol dar nepradėjote kito.'],
  'Swiss System':[
    'You can switch to playoffs after any completed round. Save all scores in that round before starting the next.',
    'Atkrintamąsias galite pradėti po bet kurio užbaigto rato. Įrašykite visus to rato rezultatus ir pasirinkite atkrintamąsias prieš pradėdami kitą ratą.']
};
function playoffPlayerGuide(){
  return t('Choose an even number of players, starting at four. The highest-ranked eligible players advance in the order shown in Standings, even when tied. Paused and withdrawn players are skipped. With 11 eligible players, you can choose the top 4, 6, 8 or 10.',
    'Pasirinkite lyginį žaidėjų skaičių, ne mažesnį nei keturi. Patenka aukščiausias vietas užėmę žaidėjai pagal eilės tvarką lentelėje, net jei jie dalijasi vieta. Laikinai nežaidžiantys ir pasitraukę žaidėjai praleidžiami. Jei gali žaisti 11 žaidėjų, galite pasirinkti pirmus 4, 6, 8 arba 10.');
}
function playoffGuide(format){
  let text;
  if(playoffTiming[format]){
    const singles=format==='Monster-DYP'||format==='Whist';
    const choices=playoffs.filter(f=>singles||f!=='Lord Have Mercy').map(nameOf);
    text=t(...playoffTiming[format])+' '+t('Choose from ','Galimi formatai – ')+new Intl.ListFormat(lang,{type:'disjunction'}).format(choices)+'.';
    text+=' '+t('Before starting, you can change the number of courts and the winning score for playoffs only. You still need a two-point lead to win. If you expect shorter matches, adjust Minutes per match to update the playoff time estimate.',
      'Prieš pradėdami galite pakeisti aikštelių skaičių ir pergalei reikalingų taškų skaičių tik atkrintamosioms. Pergalei vis tiek reikia bent dviejų taškų persvaros. Jei tikitės trumpesnių rungtynių, pakeiskite reikšmę lauke „Minutės rungtynėms“. Numatoma atkrintamųjų trukmė bus perskaičiuota.');
    if(singles)text+=' '+playoffPlayerGuide();
  }else{
    text=format===kingFormat?t('The final round decides the title. There is no separate playoff.','Nugalėtojus lemia finalinis ratas. Papildomų atkrintamųjų nėra.'):format==='Last One Standing'?t('There is no playoff stage. Remaining lives decide first place, with standings tiebreakers if needed.',
      'Papildomų atkrintamųjų nėra. Pirmąją vietą lemia likusios gyvybės, o jei jų po lygiai – papildomi lentelės rodikliai.'):
      t('This format is already a playoff. Its results decide the final places and the tournament ends here.',
        'Šis formatas jau yra atkrintamosios. Jų rezultatai lemia galutines vietas, ir turnyras baigiasi.');
  }
  return '<p><b>'+t('Playoff options','Atkrintamųjų galimybės')+'</b><br>'+esc(text)+'</p>';
}
function modeChoice(format){
  const mode=modes[format],selected=modeKey(draft.format)===format;
  return '<button type="button" class="format" data-format="'+format+'" aria-pressed="'+selected+'"><img class="mode-icon" src="./modes/'+mode.icon+(format===kingFormat?'.svg':'.png')+'" alt=""><span>'+nameOf(format)+'</span></button>'+
    (selected?'<div class="mode-description"><strong>'+esc(mode.summary[lang])+'</strong><details><summary>'+
      t('How it works','Kaip žaidžiama')+'</summary><p>'+esc(mode.details[lang])+'</p><p>'+esc(courtTiming(format,lang))+'</p><p><b>'+
      t('Can players join, take a break, or leave?','Ar žaidėjai gali prisijungti, padaryti pertrauką ar pasitraukti?')+
      '</b><br>'+esc(mode.participation[lang])+'</p>'+playoffGuide(format)+'</details></div>':'');
}
const individual=g=>(rotating(g.format)&&!g.fixed)||g.solo||g.pairPlayers;
const doublesDraw=g=>(rotating(g.format)&&!g.fixed)||g.pairPlayers;
const editableRounds=f=>['Monster-DYP','Rounds','Swiss System'].includes(f);
function persist(){if(game?.format==='Monster-DYP')planShuffle(game);else if(game&&game.format!==kingFormat)prepareNextRound(game);storeSession();}
function storeSession(){try{if(game)sessionStorage.setItem(key,JSON.stringify(game));else sessionStorage.removeItem(key);storageOK=true;}catch{storageOK=false;}status();}
function status(){$('status').textContent=!storageOK?t('Session memory only · keep this page open','Laikina atmintis · neužverkite puslapio'):ready?t('Available offline','Veikia be interneto'):t('On this device','Šiame įrenginyje');}
function modal(html){$('info').innerHTML=html;$('dialog').showModal();}
function hero(title,sub){return '<div class="hero"><div><h1>'+esc(title)+'</h1><p>'+esc(sub)+'</p></div><div class="court" aria-hidden="true"></div></div>';}
const fieldNotes={
  kingTarget:['The first pair to reach this score in the final wins immediately.','Pirmoji šią taškų ribą finale pasiekusi pora iškart laimi.'],
  kingMinutes:['The clock runs for this long in each round, including the final.','Kiekvienas ratas, įskaitant finalą, trunka tiek minučių.'],
  title:['This name appears above the schedule and on the exported snapshot.','Šis pavadinimas rodomas virš tvarkaraščio ir eksportuotoje suvestinėje.'],
  names:['Enter a different name on each occupied line. The counter shows how many you have entered.','Kiekvienoje užpildytoje eilutėje įrašykite skirtingą vardą. Skaitiklis rodo, kiek vardų įvedėte.'],
  'robin-schedule':['Play every team creates the full group schedule immediately. Choose number of rounds opens one round at a time.','Pasirinkus žaisti su visomis komandomis, iškart sudaromas visas grupės tvarkaraštis. Pasirinkus ratų skaičių, atveriama po vieną ratą.'],
  courts:['Choose how many courts are available at the same time. Each doubles match needs four players.','Pasirinkite, kiek aikštelių galima naudoti vienu metu. Vienoms dvejetų rungtynėms reikia keturių žaidėjų.'],
  rounds:['A round is one set of scheduled matches. If there are fewer courts than matches, the matches take turns.','Ratas apima visas tam ratui suplanuotas rungtynes. Jei aikštelių mažiau nei rungtynių, rungtynės suskirstomos į kelias grupes.'],
  target:['Play to this score and finish with a lead of at least two. With a target of 21, a 20–20 tie can end at 22–20.','Žaiskite iki šios ribos ir laimėkite bent dviejų taškų skirtumu. Žaidžiant iki 21, po lygiųjų 20–20 setas gali baigtis 22–20.'],
  extraMinutes:['Optional allowance for the longest match when several courts play together. If a typical match takes 15 minutes and the last court usually finishes after 18, enter 3.','Papildomas laikas ilgiausioms rungtynėms, kai žaidžiama keliose aikštelėse vienu metu. Jei rungtynės paprastai trunka 15 min., o paskutinėje aikštelėje baigiasi po 18 min., įrašykite 3.'],
  minutes:['Estimated duration of one match. Matches on different courts can run at the same time.','Numatoma vienų rungtynių trukmė. Skirtingose aikštelėse rungtynės gali vykti vienu metu.'],
  groups:['Teams play opponents from their own group. Choose 1 to put all teams together.','Komandos žaidžia su savo grupės varžovais. Pasirinkite 1, jei visos komandos žais vienoje grupėje.'],
  byeRating:['With 5 teams, 4 play and 1 has no opponent that round. The resting team earns a win and 2 points if checked, or 0 points if unchecked. This applies only to a scheduled rest.','Jei yra 5 komandos, 4 žaidžia, o 1 tame rate neturi varžovo. Pažymėjus šią parinktį, besiilsinčiai komandai įskaitoma pergalė ir skiriami 2 taškai. Nepažymėjus ji gauna 0 taškų. Tai taikoma tik tvarkaraštyje numatytam poilsiui.'],
  shuffle:['Randomize the starting order for the opening draw. Leave unchecked to use the entry order.','Prieš sudarant pirmą ratą dalyvių eilė sumaišoma. Nepažymėjus naudojama įvedimo tvarka.'],
  bronze:['Add a match between the two losing semifinalists to decide third place.','Pridėti rungtynes tarp pusfinaliuose pralaimėjusių komandų dėl trečios vietos.'],
  dutch:['Within a group of teams with equal points, prefer opponents from opposite halves of the group.','Tarp vienodai taškų surinkusių komandų pirmenybė teikiama varžovams iš skirtingų grupės pusių.'],
  lives:['Each loss costs one life. A player or fixed team is eliminated when their lives reach zero.','Po kiekvieno pralaimėjimo prarandama viena gyvybė. Praradęs visas gyvybes žaidėjas arba pastovi komanda iškrenta.'],
  fixed:['Keep the same two players together throughout the tournament and count lives per team.','Tie patys du žaidėjai visą turnyrą žaidžia kartu. Gyvybės skaičiuojamos komandai.']
};
function fieldHeading(id,label,checkbox=''){
  return '<div class="field-heading"><label for="'+id+'">'+checkbox+label+'</label><button class="field-info" data-info="'+id+'" type="button" aria-haspopup="dialog" aria-label="'+esc(t('About ','Apie lauką „')+label+t('','“'))+'"><span aria-hidden="true">i</span></button></div>';
}
function bindFieldHelp(root,content=id=>'<p>'+esc(t(...fieldNotes[id]))+'</p>'){
  root.querySelectorAll('[data-info]').forEach(button=>button.onclick=()=>{
    const id=button.dataset.info;
    const label=$(id).labels[0].textContent.trim();
    modal('<h2 id="field-note-title">'+esc(label)+'</h2>'+content(id));
    $('dialog').setAttribute('aria-labelledby','field-note-title');
    $('dialog').addEventListener('close',()=>$('dialog').removeAttribute('aria-labelledby'),{once:true});
  });
}
function setup(){
  const king=draft.format===kingFormat;
  draft.pairPlayers=!rotating(draft.format)||draft.fixed;
  const players=individual(draft);
  const number=(id,label,max)=>'<div class="setup-field">'+fieldHeading(id,label)+'<input id="'+id+'" type="number" inputmode="numeric" min="1" max="'+max+'" required value="'+esc(draft[id])+'"></div>';
  const toggle=(id,label)=>'<div class="setup-field">'+fieldHeading(id,label,'<input type="checkbox" id="'+id+'" '+(draft[id]?'checked':'')+'> ')+'</div>';
  const schedule=modeKey(draft.format)==='Round Robin'
    ? '<div class="setup-field">'+fieldHeading('robin-schedule',t('Round Robin schedule','Ratų sistemos tvarkaraštis'))+'<select id="robin-schedule"><option value="Round Robin">'+t('Play every team','Žaisti su visomis komandomis')+'</option><option value="Rounds" '+(draft.format==='Rounds'?'selected':'')+'>'+t('Choose number of rounds','Pasirinkti ratų skaičių')+'</option></select></div>'
    : '';
  const settings=(draft.format==='Elimination'?toggle('bronze',t('Play for third place','Žaisti dėl trečios vietos')):'')+(['Round Robin','Rounds'].includes(draft.format)?number('groups',t('Groups','Grupės'),32):'')+
    (['Swiss System','Round Robin','Rounds'].includes(draft.format)?toggle('byeRating',t('Count a rest round as a win','Poilsio ratą įskaityti kaip pergalę')):'')+
    toggle('shuffle',t('Shuffle starting order','Sumaišyti pradinę eilę'))+
    (draft.format==='Swiss System'?toggle('dutch',t('Dutch pairings','Olandiškas poravimas')):'')+
    (draft.format==='Last One Standing'?number('lives',t('Lives','Gyvybės'),12)+toggle('fixed',t('Use fixed teams','Nekintančios komandos')):'');
  app.innerHTML=hero(t('Tournament desk','Turnyrų centras'),t('Beach volleyball · Session setup','Paplūdimio tinklinis · Turnyro kūrimas'))+
  '<form id="setup"><div class="layout"><section class="panel"><h2>'+t('Tournament Modes','Turnyro formatai')+'</h2><div class="formats">'+formatGroups.map(group=>'<div class="format-group"><h3>'+esc(group[lang])+'</h3>'+group.formats.map(modeChoice).join('')+'</div>').join('')+'</div></section><section class="panel"><h2>'+t('Session details','Turnyro duomenys')+'</h2><div class="setup-field">'+fieldHeading('title',t('Tournament name','Turnyro pavadinimas'))+'<input id="title" maxlength="64" placeholder="'+t('Beach session','Paplūdimio turnyras')+'" value="'+esc(draft.title)+'"></div><div class="setup-field">'+fieldHeading('names',players?t('Players','Žaidėjai'):t('Teams','Komandos'))+'<small>'+(draft.pairPlayers?t('One player per line. Lines 1 and 2 form a team, then 3 and 4, and so on.','Po vieną žaidėją eilutėje. Pirmi du sudaro porą, tada trečias ir ketvirtas ir t. t.'):players?t('One player per line','Po žaidėją eilutėje'):t('One fixed pair per line · 2–64 teams','Po porą eilutėje · 2–64 komandos'))+'</small><span class="roster-field"><span class="roster-gutter" aria-hidden="true"><span id="roster-numbers"></span></span><textarea rows="4" id="names" aria-describedby="roster-count roster-duplicates" wrap="off" required>'+esc(draft.names)+'</textarea></span></div><p class="roster-total" id="roster-count" role="status"></p><p id="roster-duplicates" role="status"></p>'+schedule+'<div class="fields">'+('<div class="setup-field">'+fieldHeading('courts',t('Courts','Aikštelės'))+'<select id="courts"></select></div>')+(!editableRounds(draft.format)?'':number('rounds',t('Number of rounds','Ratų skaičius'),64))+(king?number('kingTarget',t('Final target','Finalo taškų riba'),99):number('target',t('Winning Score','Taškai pergalei'),99))+(king?number('kingMinutes',t('Minutes per round','Minutės ratui'),240):number('minutes',t('Minutes per match','Minutės rungtynėms'),240))+'</div><div id="extra-time" hidden>'+fieldHeading('extraMinutes',t('Extra minutes per multi-court group','Papildomos minutės žaidžiant keliose aikštelėse vienu metu'))+'<input id="extraMinutes" type="number" min="0" max="240" inputmode="numeric" value="'+esc(draft.extraMinutes)+'"></div>'+(!editableRounds(draft.format)?'':'<small>'+t('A match is one pair against another. A round includes all its scheduled matches.','Rungtynėse žaidžia dvi poros. Ratą sudaro visos tam ratui suplanuotos rungtynės.')+'</small>')+settings+'<p id="court-preview" class="capacity" role="status" hidden></p><p id="plan" aria-live="polite"></p><p id="error" class="error" role="alert"></p><button class="primary">'+t('Start tournament →','Pradėti turnyrą →')+'</button></section></div></form>';
  bindFieldHelp(app);
  updateRosterNumbers();
  $('names').onscroll=alignRosterNumbers;
  updateCourtOptions();
  updateCourtPreview();
  $('setup').oninput = event => {
    readDraft();
    if(event.target.id==='robin-schedule'){
      draft.format=event.target.value;
      if(!Number.isInteger(draft.rounds)||draft.rounds<1||draft.rounds>64)draft.rounds=5;
      setup();$('robin-schedule').focus();return;
    }
    if(['fixed','solo'].includes(event.target.id)){setup();return;}
    if (event.target.id === 'names') { updateRosterNumbers(); updateCourtOptions(); }
    if (['courts','names','minutes','kingMinutes','extraMinutes','rounds','lives','groups','bronze','shuffle'].includes(event.target.id)) updateCourtPreview(event.target.id!=='rounds');
  };
  app.querySelectorAll('[data-format]').forEach(btn=>btn.onclick=()=>{readDraft();if(modeKey(draft.format)===btn.dataset.format)return;suggestedFor=0;draft.rounds=5;draft.fixed=false;draft.solo=false;draft.groups=1;draft.byeRating=false;draft.bronze=false;draft.format=btn.dataset.format;setup();app.querySelector('[aria-pressed=true]').focus();});
  $('setup').onsubmit=e=>{e.preventDefault();readDraft();try{game=createSessionFromSetup();round=0;tab='matches';persist();render();window.scrollTo(0,0);}catch(err){$('error').textContent=err.message==='pairs'?t('Enter an even number of players (at least 4) to form doubles teams.','Įveskite lyginį žaidėjų skaičių (bent 4), kad susidarytų poros.'):err.message==='whist'?t('Full Partner Rotation needs 4, 5, 8, 9, 12, 13… players (up to 97, or 101).','Visos porininkų rotacijos žaidėjų skaičius: 4, 5, 8, 9, 12, 13… iki 97 arba 101.'):t('Check the roster size and use unique names up to 48 characters each.','Patikrinkite dalyvių skaičių. Vardai turi būti unikalūs, iki 48 simbolių.');}};
}
function alignRosterNumbers(){
  $('roster-numbers').style.transform='translateY(-'+$('names').scrollTop+'px)';
}
const whistCounts=[...whistSizes].sort((a,b)=>a-b);
function whistRosterHint(count){
  if(!count)return t('Full Partner Rotation supports groups of 4, 5, 8, 9, 12, 13… up to 97, plus 101.','Visai porininkų rotacijai tinka 4, 5, 8, 9, 12, 13… žaidėjų grupėms iki 97, taip pat 101 žaidėjui.');
  if(whistCounts.includes(count))return t(
    '✓ Full Partner Rotation works with '+count+' players. Each player plays '+(count-1)+' matches.',
    '✓ Žaidėjų skaičius tinka. Rungtynių vienam žaidėjui – '+(count-1)+'.');
  const lower=whistCounts.findLast(n=>n<count), upper=whistCounts.find(n=>n>count);
  const choices=[];
  if(lower)choices.push(t('remove '+(count-lower)+' for a group of '+lower,'pašalinti '+(count-lower)+' (liks '+lower+')'));
  if(upper)choices.push(t('add '+(upper-count)+' for a group of '+upper,'pridėti '+(upper-count)+' (bus '+upper+')'));
  const other=count>=4&&count<=64?t(' To keep everyone, choose Partner Shuffle.',' Jei norite žaisti su visais, rinkitės „Porų burtai“.'):'';
  return t('For Full Partner Rotation, ','Visai porininkų rotacijai reikia ')+choices.join(t(' or ',' arba '))+'.'+other;
}
function updateRosterNumbers(){
  const input=$('names');
  const entries=input.value.split('\n').map(line=>line.trim());
  const groups=new Map();
  let count=0;
  const labels=entries.map(name=>{
    if(!name)return '';
    const key=name.toLowerCase();
    if(!groups.has(key))groups.set(key,{name,numbers:[]});
    groups.get(key).numbers.push(++count);
    return String(count);
  });
  const duplicates=[...groups.values()].filter(group=>group.numbers.length>1);
  const numbers=$('roster-numbers');
  numbers.replaceChildren();
  entries.forEach((name,index)=>{
    const row=document.createElement('span');
    row.className='roster-line';
    if(groups.get(name.toLowerCase())?.numbers.length>1)row.classList.add('duplicate');
    row.textContent=labels[index];
    if(index)numbers.append('\n');
    numbers.append(row);
  });
  const details=duplicates.map(group=>group.name+' (#'+group.numbers.join(', #')+')').join(' · ');
  const message=details?t('Repeated names','Pasikartojantys vardai arba pavadinimai')+' · '+details:'';
  $('roster-duplicates').textContent=message;
  const whist=draft.format==='Whist';
  const missing=4-count;
  const shortRoster=input.value.length>0 && missing>0;
  let hint='';
  if(!message){
    if(shortRoster)hint=t('Add '+missing+' more '+(missing===1?'player':'players')+' to start. Doubles needs 4 players.',
      'Pridėkite dar '+missing+' '+(missing===1?'žaidėją':'žaidėjus')+'. Dvejetų rungtynėms reikia 4 žaidėjų.');
    else if(whist)hint=whistRosterHint(count);
  }
  const invalidKing=draft.format===kingFormat&&count>0&&(count<4||count>10||count%2!==0);
  if(invalidKing&&!message)hint=t('Enter 4, 6, 8 or 10 players to form 2–5 fixed pairs.','Įrašykite 4, 6, 8 arba 10 žaidėjų, kad susidarytų 2–5 pastovios poros.');
  const countError=invalidKing || shortRoster || (count && whist && !whistCounts.includes(count)) ? hint : '';
  input.setCustomValidity(message || countError || '');
  if(message || countError)input.setAttribute('aria-invalid','true');
  else input.removeAttribute('aria-invalid');
  const label=individual(draft)?t('Players entered','Įvesta žaidėjų'):t('Teams entered','Įvesta komandų');
  $('roster-count').textContent=[label+' · '+count,hint].filter(Boolean).join(' — ');
  alignRosterNumbers();
}
function rosterNames() {
  return draft.names.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}
function updateCourtOptions() {
  const selector = $('courts');
  const perCourt = doublesDraw(draft) ? 4 : 2;
  const count = new Set(rosterNames().map(name => name.toLowerCase())).size;
  const maximum = Math.min(draft.format===kingFormat?1:draft.format==='Whist'?25:16, Math.floor(count / perCourt));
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
function createSessionFromSetup(){
  const session=create({...draft,...(draft.format===kingFormat?{target:draft.kingTarget,minutes:draft.kingMinutes}:{}),title:draft.title||t('Beach session','Paplūdimio turnyras'),names:rosterNames()});
  if(session.format==='Monster-DYP'&&shufflePreview?.key===shufflePreviewKey(session)){
    session.order=shufflePreview.session.order;
    session.rounds=shufflePreview.session.rounds;
    session.shuffleScheduled=true;
  }
  shufflePreview=null;
  if(session.format==='Monster-DYP')startShuffleTournament(session);
  return session;
}
function shufflePreviewKey(session){
  return JSON.stringify([session.names,session.limit,session.courts,draft.shuffle]);
}
function partnerSummary(session){
  const counts=session.names.map(()=>new Map());
  for(const round of session.rounds)for(const match of round.matches)for(const [a,b] of match.sides){
    counts[a].set(b,(counts[a].get(b)||0)+1);
    counts[b].set(a,(counts[b].get(a)||0)+1);
  }
  function metric(values,enOne,enMany,ltOne,ltFew,ltOther){
    const min=Math.min(...values),max=Math.max(...values);
    const number=min===max?String(min):min+'–'+max;
    const ltForm=new Intl.PluralRules('lt').select(max);
    return number+' '+t(max===1?enOne:enMany,({one:ltOne,few:ltFew})[ltForm]||ltOther);
  }
  const frequencies=counts.map(row=>Array.from(row.values()));
  const twice=frequencies.map(row=>row.filter(n=>n===2).length);
  const min=Math.min(...twice),max=Math.max(...twice);
  const repeatCount=min===max?String(min):min+'–'+max;
  return [
    metric(frequencies.map(row=>row.reduce((a,b)=>a+b,0)),'match per player','matches per player','rungtynės vienam žaidėjui','rungtynės vienam žaidėjui','rungtynių vienam žaidėjui'),
    metric(counts.map(row=>row.size),'different partner','different partners','skirtingas porininkas','skirtingi porininkai','skirtingų porininkų'),
    t('you partner with '+repeatCount+' of them twice','su '+repeatCount+' iš jų žaisite po du kartus')
  ].join(' · ')+'.';
}
function updateCourtPreview(clampRounds=true,drawRequested=false) {
  const preview = $('court-preview');
  const names = rosterNames();
  const players = individual(draft);
  $('extra-time').hidden=true;
  $('extraMinutes').disabled=true;
  let session;
  $('plan').textContent = '';
  try {
    // Only the format, roster and court count affect the opening wave.
    session = create({...draft, names, rounds:Math.max(1,Math.min(64,draft.rounds||1)), target:21,preview:true});
  } catch {
    if(draft.pairPlayers&&names.length>=4&&names.length%2)$('plan').textContent=t('Enter an even number of players (at least 4) for doubles.','Dvejetams reikia lyginio žaidėjų skaičiaus (bent 4).');
    preview.hidden = true;
    preview.textContent = '';
    return;
  }
  if(draft.format===kingFormat){
    preview.hidden=false;
    preview.textContent=t('1 court in use · '+(names.length-4)+' players resting','Naudojama 1 aikštelė · ilsisi '+(names.length-4)+' žaid.');
    $('plan').textContent=t('Rounds','Ratai')+' · '+session.limit+' / '+t('Playing time up to','Žaidimo trukmė iki')+' '+formatDuration(session.limit*draft.kingMinutes);
    return;
  }
  if(draft.format==='Rounds'){
    const sizes=session.groups?.map(group=>group.length) || [session.names.length];
    const max=Math.max(...sizes.map(n=>n-1+n%2));
    $('rounds').max=max;
    if(clampRounds && draft.rounds>max){draft.rounds=max;$('rounds').value=max;}
  }
  const courts = session.rounds[0].matches.filter(match => match.wave === 1).length;
  const resting = names.length - courts * (doublesDraw(draft) ? 4 : 2);
  const plural = new Intl.PluralRules('lt');
  function noun(count, one, few, other) {
    return ({one, few})[plural.select(count)] || other;
  }
  const courtText = t(courts + (courts === 1 ? ' court in use' : ' courts in use'),
    'Naudojama: ' + courts + ' ' + noun(courts, 'aikštelė', 'aikštelės', 'aikštelių'));
  const entry = players ? t(resting === 1 ? 'player' : 'players', noun(resting,'žaidėjas','žaidėjai','žaidėjų'))
    : t(resting === 1 ? 'team' : 'teams', noun(resting,'komanda','komandos','komandų'));
  preview.hidden = false;
  preview.textContent = courtText + ' · ' +
    t(resting + ' ' + entry + ' resting', 'Ilsisi: ' + resting + ' ' + entry);
  const details = [];
  let offerDraw=false;
  if (draft.format === 'Monster-DYP') {
    const recommended = suggestedRounds(names.length);
    if (suggestedFor !== names.length) {
      suggestedFor = names.length;
      draft.rounds = recommended;
      $('rounds').value = recommended;
    }

    details.push(t('Suggested rounds', 'Siūlomas ratų skaičius') + ' · ' + recommended);
    if ($('rounds').validity.valid) {
      session.limit=draft.rounds;
      const key=shufflePreviewKey(session);
      // Large randomized draws can take time. Generate those on request and
      // retain the exact draw so setup and the started tournament agree.
      if(shufflePreview?.key!==key&&(drawRequested||names.length<=12)){
        planShuffle(session);
        shufflePreview={key,session};
      }
      if(shufflePreview?.key===key)details.push(partnerSummary(shufflePreview.session));
      else{
        const average=courtWaves(session).totalMatches*4/names.length;
        const games=Number.isInteger(average)?average:Math.floor(average)+'–'+Math.ceil(average);
        details.push(t('Matches per player','Rungtynių vienam žaidėjui')+' · '+games);
        offerDraw=true;
      }
    }
  }
  const {waves,parallel,totalMatches}=courtWaves(session);
  $('extra-time').hidden=!parallel;
  $('extraMinutes').disabled=!parallel;
  if ((!$('rounds') || $('rounds').validity.valid) && $('minutes').validity.valid && $('extraMinutes').validity.valid) {
    const extra=parallel*draft.extraMinutes;
    const duration=waves*draft.minutes+extra;
    if(session.tree || draft.format==='Monster-DYP'){
      details.push(t('Total matches','Iš viso rungtynių')+' · '+totalMatches);
    }
    const label=draft.format==='Last One Standing'?t('Estimated first round','Numatoma pirmojo rato trukmė'):t('Estimated tournament time','Numatoma turnyro trukmė');
    details.push(label+' · ≈ '+formatDuration(duration)+' ('+waves+' × '+draft.minutes+(extra?' + '+parallel+' × '+draft.extraMinutes:'')+' min)');
    if(draft.format==='Last One Standing')details.push(t('Total time depends on eliminations.','Visa trukmė priklauso nuo iškritimų.'));

  }
  $('plan').textContent = details.join('  /  ');
  if(offerDraw){
    const button=document.createElement('button');
    button.type='button';
    button.textContent=t('Show partner counts','Rodyti porininkų skaičių');
    button.onclick=()=>updateCourtPreview(false,true);
    $('plan').append(' ',button);
  }

}
function readDraft(){for(const id of ['shuffle','fixed','dutch','solo','byeRating','bronze'])if($(id))draft[id]=$(id).checked;for(const id of ['title','names','courts','rounds','target','minutes','kingTarget','kingMinutes','extraMinutes','lives','groups'])if($(id))draft[id]=['title','names'].includes(id)?$(id).value:Number($(id).value);}
const sideName=(side,stage=game)=>side.map(id=>stage.names[id]).join(' / ');
function eliminatedIcon(){
  const label=t('Eliminated · no lives left','Iškrito · gyvybių nebeliko');
  return ' <img class="eliminated-icon" src="./modes/eliminated.svg" alt="'+label+'" title="'+label+'">';
}
function eliminationRounds(stage=game){
  if(stage.format!=='Last One Standing')return new Map();
  return new Map(standings(stage).filter(row=>row.lives===0).map(row=>[row.id,row.stage]));
}
function matchSide(side,out,roundNumber,stage=game){
  return side.map(id=>esc(stage.names[id])+(out.get(id)===roundNumber?eliminatedIcon():'')).join(' / ');
}
function groupLabel(match,matches){
  return matches.some(m=>m.wave>1)?t('Group ','Grupė ')+match.wave+' · ':'';
}
function courtLabel(m,stage,matches){
  const group=groupLabel(m,matches);
  if(shuffleScheduled(stage)){
    if(m.score||m.onCourt)return group+t('Court','Aikštelė')+' '+(m.onCourt||m.court);
    return group+t('Planned match','Suplanuotos rungtynės');
  }
  const node=stage.tree?.[m.node];
  const labels={lower:t('Lower bracket','Apatinė lentelė'),final:t('Grand final','Finalas'),bronze:t('Third place','Dėl trečios vietos')};
  if(stage.format==='Double Elimination')labels.upper=t('Upper bracket','Viršutinė lentelė');
  const label=labels[node?.label];
  return (label?label+' · ':'')+group+t('Court','Aikštelė')+' '+(m.onCourt||m.court);
}
function ranking(stage=game){
  if(stage.groups)return '<h2>'+t('Group standings','Grupių lentelės')+'</h2>'+stage.groups.map((ids,i)=>'<h3>'+t('Group','Grupė')+' '+(i+1)+'</h3>'+rankingTable(ids,stage)).join('');
  return rankingTable(undefined,stage);
}
function survivalFinish(rows,stage){
  const first=rows[0].r;
  if(stage.fixed)return t(first.name+' won as the only pair with lives left.',first.name+' laimėjo, nes tik ši pora dar turėjo gyvybių.');
  const survivors=rows.filter(({r})=>r.lives>0).length;
  const end=t('Only '+survivors+' players had lives left. Another doubles match needs four.',
    'Gyvybių dar turėjo tik '+survivors+' žaidėjai. Kitoms dvejetų rungtynėms reikia keturių.');
  const winners=rows.filter(row=>row.place===1);
  if(winners.length>1){
    const names=new Intl.ListFormat(lang).format(winners.map(({r})=>r.name));
    return end+' '+t(names+' share first place because their remaining lives and all tiebreakers are equal.',
      names+' dalijasi pirmąja vieta, nes sutapo ir likusios gyvybės, ir visi papildomi rodikliai.');
  }
  const next=rows[1].r;
  const key=first.keys.findIndex((value,i)=>value!==next.keys[i]);
  if(key===0)return end+' '+t(first.name+' won with the most lives left ('+first.lives+').',
    first.name+' laimėjo, nes turėjo daugiausia gyvybių ('+first.lives+').');
  const reasons=[
    '',
    t('last round played','paskutinis žaistas ratas'),
    t('wins minus losses','pergalių ir pralaimėjimų skirtumas'),
    t('rally point difference','pelnytų ir praleistų taškų skirtumas')
  ];
  return end+' '+t(first.name+' and '+next.name+' tied on lives. '+first.name+' won on the tiebreaker for '+reasons[key]+' ('+first.keys[key]+' vs '+next.keys[key]+').',
    first.name+' ir '+next.name+' turėjo po lygiai gyvybių. Pirmąją vietą nulėmė '+reasons[key]+' ('+first.keys[key]+' ir '+next.keys[key]+').');
}
function finalResult(rows,stage){
  if(!stage.version || !rows.length)return rule(stage);
  if(stage.format==='Last One Standing')return survivalFinish(rows,stage);
  if(stage.tree || stage.format==='Direct Playoffs'){
    const finalNode=stage.tree?.findLastIndex(node=>node.label!=='bronze');
    const match=stage.tree?stage.rounds.flatMap(r=>r.matches).find(m=>m.node===finalNode):stage.rounds[0].matches[0];
    if(!match?.score)return rule(stage);
    const winner=Number(match.score[1]>match.score[0]);
    const names=sideName(match.sides[winner],stage), opponent=sideName(match.sides[1-winner],stage);
    const score=match.score[winner]+'–'+match.score[1-winner];
    const event=stage.format==='Direct Playoffs'?t('the first-place match','rungtynes dėl pirmos vietos'):
      stage.format==='Double Elimination'?t('the grand final','didįjį finalą'):t('the final','finalą');
    return t(names+' won '+event+' against '+opponent+', '+score+'.',
      names+' laimėjo '+event+' prieš '+opponent+' rezultatu '+score+'.');
  }
  const first=rows[0].r;
  const winners=rows.filter(row=>row.place===1);
  if(winners.length>1){
    const names=new Intl.ListFormat(lang).format(winners.map(({r})=>r.name));
    return t(names+' share first place because their scores are equal on every ranking criterion.',
      names+' dalijasi pirmąja vieta, nes visi vietą lemiantys rodikliai sutapo.');
  }
  if(rows.length===1)return t(first.name+' finished first as the only entry in the group.',first.name+' užėmė pirmą vietą kaip vienintelis grupės dalyvis.');
  const next=rows[1].r;
  const key=first.keys.findIndex((v,i)=>v!==next.keys[i]);
  const margin=t('wins minus losses','pergalių ir pralaimėjimų skirtumas');
  const diff=t('rally point difference','pelnytų ir praleistų taškų skirtumas');
  const points=t('match points','turnyro taškai');
  let criteria=[points,margin,diff];
  if(stage.format==='Monster-DYP')criteria=[t('adjusted average match points','pakoreguotas turnyro taškų vidurkis'),
    t('opponents’ average match points','varžovų turnyro taškų vidurkis'),margin,diff];
  if(stage.format==='Swiss System')criteria=[points,t('opponents’ total match points (Buchholz)','varžovų turnyro taškų suma (Buchholco rodiklis)'),
    t('opponents’ total Buchholz (second-order Buchholz)','varžovų Buchholco rodiklių suma')];
  let digits=2;
  const value=n=>n.toLocaleString(lang,{maximumFractionDigits:digits});
  while(digits<20 && value(first.keys[key])===value(next.keys[key]))digits++;
  const comparison=value(first.keys[key])+' vs '+value(next.keys[key]);
  if(key===0)return t(first.name+' finished ahead of '+next.name+' on '+criteria[0]+' ('+comparison+').',
    first.name+' užėmė pirmą vietą. Lėmė '+criteria[0]+' ('+value(first.keys[0])+' ir '+value(next.keys[0])+', lyginant su '+next.name+').');
  return t(first.name+' and '+next.name+' tied on '+criteria[0]+'. '+first.name+' took first on '+criteria[key]+' ('+comparison+').',
    first.name+' ir '+next.name+' pagrindinis rodiklis sutapo ('+criteria[0]+'). Pirmąją vietą nulėmė '+criteria[key]+' ('+value(first.keys[key])+' ir '+value(next.keys[key])+').');
}
function shuffleAveragesHelp(){
  return t('ØP* is your average match points per match. An asterisk beside your value means it was adjusted for missed matches. ØBH is the average of your opponents’ match-point averages, counting each encounter.',
    'ØP* – jūsų vidutinis turnyro taškų skaičius per rungtynes. Žvaigždutė prie reikšmės rodo, kad vidurkis pakoreguotas dėl praleistų rungtynių. ØBH – jūsų varžovų taškų vidurkių vidurkis. Kiekvienas susitikimas įskaičiuojamas atskirai.');
}
function rankingTable(ids,stage){
  const finished=complete(stage);
  const rows=ranked(ids,stage);
  const explanation=finished?finalResult(rows,stage):rule(stage);
  const trophy=finished?' <span role="img" aria-label="'+t('First place','Pirmoji vieta')+'">🏆</span>':'';
  const columns=[['played',t('Played','Žaista')],['wins',t('Wins','Perg.')],['points',t('Pts','Tšk.')]];
  if(stage.format==='Monster-DYP')columns.unshift(['fair','ØP*'],['oppAverage','ØBH']);
  if(stage.format==='Swiss System')columns.push(['bh','BH₁'],['bh2','BH₂']);
  if(stage.format==='Last One Standing')columns.unshift(['lives',t('Lives','Gyvybės')]);
  columns.push(['diff','+/−']);
  return '<h2>'+t('Standings','Lentelė')+'</h2><p>'+esc(explanation)+'</p>'+
    (stage.format==='Monster-DYP'?'<details><summary>'+t('What are ØP* and ØBH?','Ką reiškia ØP* ir ØBH?')+'</summary><p>'+shuffleAveragesHelp()+'</p></details>':'')+'<div class="board"><table><thead><tr>'+
    ['#',t('Entry','Dalyvis'),...columns.map(c=>c[1])].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(({r,place})=>'<tr><td>'+place+'</td><td>'+esc(r.name)+(place===1?trophy:'')+(stage.format==='Last One Standing'&&r.lives===0?eliminatedIcon():'')+'</td>'+columns.map(([key])=>'<td>'+
      (['fair','oppAverage'].includes(key)?r[key].toFixed(2)+(key==='fair'&&r.corrected?'*':''):r[key])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function ranked(ids,stage=game){
  let last,place=0;
  return standings(stage).filter(r=>!ids||ids.includes(r.id)).map((r,i)=>{
    const key=r.keys?.join('|');
    if(key===undefined||key!==last)place=i+1;
    last=key;return {r,place};
  });
}
function rule(stage=game){
  if(!stage.version)return t('Original session standings.','Ankstesnės sesijos lentelė.');
  if(stage.format==='Monster-DYP')return t('Fair average match points, then opponent average, set difference and rally difference. A win earns 2 match points.','Taškų vidurkis, varžovų vidurkis, setų ir žaidimo taškų skirtumas. Už pergalę – 2 taškai.');
  if(stage.format==='Swiss System')return t('Match points, then Buchholz and second-order Buchholz.','Taškai, tada Buchholco ir antros eilės Buchholco rodikliai.');
  if(stage.tree||stage.format==='Direct Playoffs')return t('Placings follow bracket results.','Vietos pagal atkrintamųjų rezultatus.');
  if(stage.format==='Last One Standing')return t('Lives remaining, then last round played.','Likusios gyvybės, tada paskutinis žaistas ratas.');
  return t('Two points per win. Ties use set difference, then rally difference.','Už pergalę – du taškai. Toliau lyginami setų ir taškų skirtumai.');
}
function showScoreValidity(form,saving=false){
  const button=form.querySelector('button[type=submit]');
  const inputs=Array.from(form.querySelectorAll('input'));
  const scores=inputs.map(input=>input.valueAsNumber);
  form.querySelectorAll('[data-step="-1"]').forEach((minus,i)=>{minus.disabled=!(scores[i]>0);});
  let message='';
  let inPlay=false;
  const filled=inputs.every(input=>input.value!=='');
  if(filled){
    const lower=Math.min(...scores), higher=Math.max(...scores);
    const needed=winningScore(game.target,lower);
    if(scores.some(n=>!Number.isSafeInteger(n)||n<0)){
      message=t('Enter whole numbers of zero or more.','Įveskite neneigiamus sveikuosius skaičius.');
    }else if(higher>needed){
      message=t('With the losing side on '+lower+', the set would have ended at '+needed+'–'+lower+'.',
        'Jei pralaimėjusi pusė surinko '+lower+' tšk., setas būtų pasibaigęs rezultatu '+needed+'–'+lower+'.');
    }else if(higher<needed){
      inPlay=true;
      message=saving?t('The set is still in play. To save, one side must have at least '+game.target+' points and lead by at least 2.',
        'Setas dar nesibaigė. Rezultatą galima įrašyti, kai komanda turi bent '+game.target+' taškų ir pirmauja bent 2 taškais.'):
        t('The set is still in play.','Setas dar nesibaigė.');
    }
  }
  const valid=filled&&!message;
  const winner=valid?scores.indexOf(Math.max(...scores)):-1;
  form.querySelectorAll('.winner-icon').forEach((icon,i)=>{icon.hidden=i!==winner;});
  const feedback=form.querySelector('.score-feedback');
  feedback.classList.toggle('error',Boolean(message)&&(!inPlay||saving));
  feedback.textContent=message;
  if(button)button.disabled=!valid&&!inPlay;
  return valid;
}
function scoreRule() {
  return t('Play to '+game.target+'. Finish as soon as one side reaches the target and leads by at least 2.',
    'Žaiskite iki '+game.target+' taškų. Setas baigiasi vos komandai pasiekus šią ribą ir pirmaujant bent 2 taškais.');
}
function scoreForm(slot,correction=false){
  const {match,round:r,index}=slot;
  const out=eliminationRounds();
  const rows=match.sides.map((side,j)=>{
    const id='score-'+r+'-'+index+'-'+j, name=esc(sideName(side));
    const step=(delta,symbol,label)=>'<button type="button" class="score-step" data-step="'+delta+'" aria-label="'+label+' · '+name+'">'+symbol+'</button>';
    const value=(correction?match.score:match.draftScore)?.[j]??0;
    return '<div class="score-row"><label for="'+id+'">'+matchSide(side,out,r+1)+' <span class="winner-icon" role="img" aria-label="'+t('Winner','Laimėtojas')+'" hidden>🏆</span></label>'+
      '<div class="score-controls">'+step(-1,'−',t('Subtract one point','Atimti vieną tašką'))+
      '<input id="'+id+'" type="number" min="0" inputmode="numeric" required value="'+esc(value)+'">'+step(1,'+',t('Add one point','Pridėti vieną tašką'))+'</div></div>';
  }).join('');
  return '<form data-score="'+index+'" data-round="'+r+'">'+rows+'<button type="submit" class="primary">'+
    (correction?t('Save correction','Išsaugoti pataisą'):t('Save score','Įrašyti rezultatą'))+'</button><p class="score-feedback" role="status"></p></form>';
}
function initializeCourts(){
  if(game.deskInitialized)return;
  if(!shuffleScheduled(game)){
    const pending=game.rounds.flatMap(r=>r.matches.filter(m=>!m.score));
    const first=game.rounds.find(r=>r.matches.some(m=>!m.score));
    const busy=new Set(),courts=new Set();
    function occupy(m){
      if(courts.has(m.court)||m.sides.flat().some(id=>busy.has(id)))return;
      m.onCourt=m.court;courts.add(m.court);m.sides.flat().forEach(id=>busy.add(id));
    }
    pending.filter(m=>m.draftScore).forEach(occupy);
    if(first){
      const wave=first.matches.find(m=>!m.score).wave;
      first.matches.filter(m=>!m.score&&m.wave===wave).forEach(occupy);
    }
  }
  game.deskInitialized=true;
  storeSession();
}
function clockTime(ms){
  if(ms===null)return '—';
  const seconds=Math.max(0,Math.floor(ms/1000));
  const pad=n=>String(n).padStart(2,'0');
  return (seconds>=3600?Math.floor(seconds/3600)+':':'')+pad(Math.floor(seconds/60)%60)+':'+pad(seconds%60);
}
function timer(start){
  return '<span class="clock" data-since="'+start+'">'+clockTime(Date.now()-start)+'</span>';
}
let shuffleTicker;
function refreshClocks(){
  const now=Date.now();
  for(const el of app.querySelectorAll('[data-since]'))el.textContent=clockTime(now-Number(el.dataset.since));
  for(const el of app.querySelectorAll('[data-until]')){
    const left=Number(el.dataset.until)-now;
    el.hidden=left<=0;
    el.querySelector('.clock').textContent=clockTime(left+999);
  }
}
function restWarning(slot,rows){
  const limit=breakMillis(game), now=Date.now();
  const tired=slot.ids.map(id=>rows[id]).filter(r=>r.streak>=3&&r.lastFinish+limit>now);
  if(!tired.length)return '';
  return '<p class="rest-warning" data-until="'+Math.max(...tired.map(r=>r.lastFinish+limit))+'">'+
    t('Suggested break','Rekomenduojama pertrauka')+' · '+esc(tired.map(r=>r.name).join(', '))+' · <b class="clock"></b></p>';
}
function fairnessSummary(stage){
  if(!shuffleScheduled(stage))return '';
  const rows=fairness(stage);
  const title=t('Fairness summary','Žaidimo balansas');
  const list=ids=>esc(ids.map(id=>stage.names[id]).join(', '))||'—';
  const active=rows.filter(r=>!stage.members?.[r.id]?.status);
  const possible=active.length*(active.length-1)/2;
  const missing=active.reduce((n,r)=>n+r.missing.length,0)/2;
  const cards=rows.map(r=>{
    const status=stage.members?.[r.id]?.status;
    const label=status==='removed'?t('Withdrawn','Pasitraukė'):status?t('Paused','Pauzė'):'';
    const repeated=r.repeats.map(([id,n])=>esc(stage.names[id])+' × '+n).join(', ')||'—';
    const stats=[
      [t('Played','Sužaista'),r.played],
      [t('Partners','Porininkai'),r.partners.size],
      [t('Repeated','Pakartotiniai'),r.repeats.length],
      [t('Missing','Trūksta'),status?'—':r.missing.length],
      [t('Longest run','Iš eilės'),r.timed?r.longest:'—'],
      [t('Play time','Žaidimo laikas'),clockTime(r.timed?r.playMs:null)],
      [t('Rest time','Poilsio laikas'),clockTime(r.breaks?r.restMs:null)]
    ];
    return '<details class="player-stats"><summary><b>'+esc(r.name)+(label?'<small>'+label+'</small>':'')+'</b>'+
      stats.map(([caption,value])=>'<span><small>'+caption+'</small>'+value+'</span>').join('')+'</summary>'+
      '<p><b>'+t('Partners','Porininkai')+'</b> · '+list([...r.partners.keys()])+'</p>'+
      '<p><b>'+t('Repeated partners','Pakartotiniai porininkai')+'</b> · '+repeated+'</p>'+
      (status?'':'<p><b>'+t('Yet to partner with','Dar nežaidė poroje su')+'</b> · '+list(r.missing)+'</p>')+
      (r.history.length?'<div class="board"><table><thead><tr>'+
        [t('Round','Ratas'),t('Partner','Porininkas'),t('Rest before','Poilsis prieš'),t('Play time','Žaidimo laikas')].map(h=>'<th>'+h+'</th>').join('')+
        '</tr></thead><tbody>'+r.history.map(h=>'<tr><td>'+h.round+'</td><td>'+esc(stage.names[h.partner])+'</td><td>'+
          clockTime(h.gap)+'</td><td>'+clockTime(h.elapsed)+'</td></tr>').join('')+'</tbody></table></div>':'')+
      (r.timed<r.played?'<small>'+t('Timed matches','Rungtynės su laiko duomenimis')+' · '+r.timed+' / '+r.played+'</small>':'')+'</details>';
  }).join('');
  return '<div class="fairness"><h3>'+title+'</h3><p class="meta">'+
    t('Unique pairs among active players','Skirtingos aktyvių žaidėjų poros')+' · '+(possible-missing)+' / '+possible+'</p><small>'+
    t('Saved matches only. Tap a player to see their partners. Missing partners include only active players.',
      'Skaičiuojamos tik baigtos rungtynės. Paspauskite žaidėją, kad matytumėte porininkus. Trūkstami porininkai skaičiuojami tik tarp aktyvių žaidėjų.')+
    '</small><small>'+t('Rest time adds the gaps between matches. A break of ','Poilsio laikas – pertraukų tarp rungtynių suma. ')+formatDuration(breakMillis(stage)/60000)+
    t(' or longer resets a run.',' ar ilgesnė pertrauka nutraukia seriją.')+'</small>'+cards+'</div>';
}
function courtDesk(){
  if(shuffleScheduled(game))return shuffleDesk(game);
  const rounds=game.nextDraw?[...game.rounds,game.nextDraw]:game.rounds;
  const pending=rounds.flatMap((r,round)=>r.matches.map((match,index)=>({match,round,index}))).filter(s=>!s.match.score);
  const active=pending.filter(s=>s.match.onCourt);
  const playing=new Set(active.flatMap(s=>s.match.sides.flat()));
  const reserved=new Set(playing);
  const courts=Array.from({length:game.courts},(_,i)=>{
    const court=i+1,live=active.find(s=>s.match.onCourt===court);
    if(live)return {court,live};
    const next=pending.find(s=>!s.match.onCourt&&s.match.sides.flat().every(id=>!reserved.has(id))&&
      s.match.court===court);
    if(next)next.match.sides.flat().forEach(id=>reserved.add(id));
    return {court,next};
  });
  return {courts,playing};
}
function matches(){
  const {courts,playing,rows}=courtDesk(),done=complete(game);
  const cards=courts.map(({court,live,next})=>{
    const slot=live||next;
    const heading='<div class="court-heading"><h3>'+t('Court','Aikštelė')+' '+court+'</h3><span class="court-state '+(live?'occupied':'free')+'">'+
      (live?t('In use','Žaidžiama'):t('Free','Laisva'))+'</span></div>';
    let body;
    if(slot){
      const scheduled=game.rounds[slot.round]??game.nextDraw;
      body='<small>'+groupLabel(slot.match,scheduled.matches)+(live?t('Playing','Žaidžiama'):t('Next match','Kitos rungtynės'))+' · '+t('Round','Ratas')+' '+(slot.round+1)+'</small>';
      if(live&&Number.isFinite(live.match.startedAt))body+='<small>'+t('Match time','Rungtynių trukmė')+' · '+timer(live.match.startedAt)+'</small>';
      body+=live?scoreForm(live):'<p class="next-pairs">'+next.match.sides.map(side=>esc(sideName(side))).join('<br>')+'</p>'+
        (rows?restWarning(next,rows):'')+'<div class="court-start"><button class="primary" data-start="'+court+'">'+t('Start now','Pradėti dabar')+'</button>'+
        '<button type="button" class="field-info" data-start-info aria-label="'+t('About starting this match','Apie rungtynių pradžią')+'"><span aria-hidden="true">i</span></button></div>';
    }else body='<p>'+ (done?t('No more matches scheduled.','Daugiau rungtynių nėra.'):t('Waiting for an available match.','Laukiama kitų rungtynių.'))+'</p>';
    return '<article class="court-box">'+heading+body+'</article>';
  }).join('');
  const bracketPlayers=new Set();
  if(game.tree){
    const results=new Map(game.rounds.flatMap(r=>r.matches).map(m=>[m.node,m]));
    game.tree.forEach((node,id)=>{
      if(results.get(id)?.score)return;
      for(const ref of [node.a,node.b]){
        let side=ref.entry;
        const prior=results.get(ref.id);
        if(prior?.score){
          const winner=Number(prior.score[1]>prior.score[0]);
          side=prior.sides[ref.side==='winner'?winner:1-winner];
        }
        side?.forEach(player=>bracketPlayers.add(player));
      }
    });
  }
  const resting=standings(game).filter(row=>!playing.has(row.id)&&!game.members?.[row.id]?.status&&
    (!game.tree||bracketPlayers.has(row.id))&&(game.format!=='Last One Standing'||row.lives>0)).sort((a,b)=>a.id-b.id);
  const restingNames=resting.map(row=>{
    const last=rows?.[row.id].lastFinish;
    return esc(row.name)+(last!=null?' ('+timer(last)+')':'');
  });
  return '<p class="court-rule">'+esc(scoreRule())+'</p><div class="court-grid">'+cards+'</div>'+
    (done?'<p class="meta">'+t('Tournament complete','Turnyras baigtas')+' · '+esc(ranked().filter(x=>x.place===1).map(x=>x.r.name).join(' / '))+'</p>':
    '<p><b>'+t('Resting','Ilsisi')+'</b> · '+(restingNames.join(', ')||t('Nobody','Niekas'))+'</p>');
}
// Earlier releases allowed single-name entries to mean either teams or singles.
function needsDoublesSetup(g){
  if(g.teamRoster||g.pairPlayers)return false;
  return g.rounds.some(r=>r.matches.some(m=>m.sides.some(side=>side.length<2)));
}
function archivedDashboard(){
  app.innerHTML=hero(game.title,nameOf(game.format))+'<section class="panel"><h2>'+t('Doubles setup required','Reikia sudaryti poras')+'</h2><p>'+
    t('This older schedule has sides with only one entry. Export its results or start a new doubles session.','Šiame ankstesniame tvarkaraštyje yra pusių su vienu įrašu. Galite išsaugoti rezultatus arba pradėti naują dvejetų turnyrą.')+
    '</p>'+ranking()+'<div class="actions"><button id="share">'+t('Export snapshot','Eksportuoti suvestinę')+'</button><button id="rebuild">'+t('Set up doubles pairs','Sudaryti dvejetų poras')+'</button></div></section>';
  $('share').onclick=exportSnapshot;
  $('rebuild').onclick=()=>{
    draft={...draft,format:formats.includes(game.format)?game.format:formats[0],title:game.title,names:game.names.join('\n'),courts:game.courts,target:game.target,fixed:Boolean(game.fixed)};
    // Keep the saved tournament until the replacement roster is submitted.
    game=null;setup();
  };
}
function formatDuration(total){
  const hours=Math.floor(total/60),minutes=total%60;
  if(!hours)return minutes+' min';
  return hours+t(' hr',' val.')+(minutes?' '+minutes+' min':'');
}
function qualifyingProgress(stage,finished){
  if(stage.plannedMatchCount==null&&!complete(stage)){
    return t('Matches finished in qualifying','Atrankoje sužaista rungtynių')+' · '+finished;
  }
  const total=stage.plannedMatchCount??finished;
  return finished<total?t('Qualifying ended after '+finished+' of '+total+' planned matches.','Atranka baigėsi sužaidus '+finished+' iš '+total+' suplanuotų rungtynių.'):
    t('Matches finished','Baigtos rungtynės')+' · '+finished+' / '+total;
}
function stageSwitcher(labels){
  if(!game.previous)return '';
  return '<div class="tabs">'+labels.map((label,i)=>
    '<button data-stage="'+i+'" aria-pressed="'+(Boolean(i)===qualifyingView)+'">'+label+'</button>').join('')+'</div>';
}
function standingsView(){
  return stageSwitcher([t('Playoff Standings','Atkrintamųjų lentelė'),t('Qualifying Standings','Atrankos lentelė')])+
    ranking(qualifyingView&&game.previous?game.previous:game);
}
function matchOutcome(stage,match,won){
  if(stage.format==='Last One Standing')return won?t('Lives unchanged','Gyvybių skaičius nepakito'):t('Lost 1 life','Prarasta 1 gyvybė');
  if(stage.format==='Direct Playoffs'){
    const places=match.sides.map(ids=>stage.order.indexOf(ids[0])+1);
    const place=won?Math.min(...places):Math.max(...places);
    return t('Place earned · ','Užimta vieta · ')+place;
  }
  if(!stage.tree)return '';
  const result=won?'winner':'loser';
  const next=stage.tree.findIndex(node=>[node.a,node.b].some(ref=>ref.id===match.node&&ref.side===result));
  if(next>=0){
    const label=stage.tree[next].label;
    if(label==='bronze')return t('Play for third place','Žais dėl trečiosios vietos');
    if(label==='lower')return t('Next in the lower bracket','Toliau žais apatiniame tinklelyje');
    return t('Advance to match #','Toliau žais rungtynėse Nr. ')+(next+1);
  }
  if(stage.tree[match.node].label==='bronze')return won?t('Third place','Trečioji vieta'):t('Fourth place','Ketvirtoji vieta');
  if(match.node===stage.tree.findLastIndex(node=>node.label!=='bronze'))return won?t('First place','Pirmoji vieta'):t('Second place','Antroji vieta');
  return t('Eliminated','Iškrito');
}
function matchDetails(stage,match){
  const signed=n=>n>0?'+'+n:String(n).replace('-','−');
  const sides=match.sides.map((ids,i)=>{
    const {wins,points,diff}=matchCredit(match.score,i);
    const outcome=matchOutcome(stage,match,wins);
    const credit=t('Played +1','Žaista +1')+' · '+t('Wins','Perg.')+' '+signed(wins)+' · '+t('Pts','Tšk.')+' '+signed(stage.version?points:match.score[i])+' · +/− '+signed(diff);
    return '<p><b>'+ids.map(id=>esc(stage.names[id])).join(' / ')+'</b><br>'+
      (outcome?outcome+'<br>':'')+(ids.length>1?t('Each player','Kiekvienam žaidėjui')+' · ':'')+credit+'</p>';
  }).join('');
  const note=stage.format==='Monster-DYP'?t('ØP* and ØBH are tournament averages. See Standings for their values and definitions.',
    'ØP* ir ØBH – turnyro vidurkiai. Jų reikšmes ir paaiškinimus rasite lentelėje.'):stage.format==='Swiss System'?
    t('BH₁ and BH₂ depend on other match results. See Standings for their current values.','BH₁ ir BH₂ priklauso nuo kitų rungtynių rezultatų. Dabartines reikšmes rasite lentelėje.'):'';
  return '<details class="match-details"><summary>'+t('Points from this match','Šių rungtynių taškai')+'</summary>'+sides+'<small>'+
    t('+/− is the difference between rally points scored and conceded.','+/− rodo pelnytų ir praleistų žaidimo taškų skirtumą.')+(note?' '+note:'')+'</small></details>';
}
function overview(){
  const archived=Boolean(game.previous&&qualifyingView);
  const stage=archived?game.previous:game;


  const columns=archived?stage.rounds.map(r=>r.matches):overviewRounds(stage);
  const finished=columns.flat().filter(m=>m.score).length;
  const openEnded=stage.format==='Last One Standing'&&!complete(stage);
  const progress=t('Matches finished','Baigtos rungtynės')+' · '+finished+(openEnded?'':' / '+columns.flat().length);
  const left=archived?0:remainingMinutes(stage,columns);
  const estimate=(openEnded?t('Estimated time left this round','Numatoma likusi šio rato trukmė'):t('Estimated time remaining','Numatomas likęs laikas'))+' · '+(left?'≈ ':'')+formatDuration(left);
  const out=eliminationRounds(stage);
  const bracketLabels=new Map();
  if(stage.tree){
    for(const matches of columns)for(const match of matches){
      bracketLabels.set(match.node,t('Match #','Rungtynės Nr. ')+(match.node+1)+' · '+courtLabel(match,stage,matches));
    }
  }
  function card(m,roundNumber){
    const planned=m.sides.some(side=>!side);
    const score=m.score??m.draftScore;
    const label=m.score?t('Finished','Baigta'):(m.draftScore||m.onCourt)?t('In progress','Vyksta'):planned?t('Planned','Planuojama'):t('Scheduled','Numatyta');
    const node=stage.tree?.[m.node];
    const sides=m.sides.map((side,j)=>{
      const ref=node?.[j===0?'a':'b'];
      const source=ref?.id!==undefined&&!node.split
        ? (ref.side==='winner'?t('Winner of ','Laimėtojai · '):t('Loser of ','Pralaimėtojai · '))+bracketLabels.get(ref.id)
        : t('Pair to be drawn','Pora paaiškės po burtų');
      const won=m.score&&m.score[j]>m.score[1-j];
      return '<div class="ov-side"><span>'+(won?'🏆 ':'')+(side?matchSide(side,out,roundNumber,stage):source)+'</span><b>'+esc(score?.[j]===''?'—':score?.[j]??'—')+'</b></div>';
    }).join('');
    const editable=m.score&&!archived;
    const edit=editable?' data-edit-round="'+(roundNumber-1)+'" data-edit-match="'+columns[roundNumber-1].indexOf(m)+'"':'';
    const tag=editable?'button':'div';
    return '<article class="ov-card '+(m.score?'finished':planned?'planned':'scheduled')+'" '+(node?'data-node="'+m.node+'"':'')+'><'+tag+(editable?' class="ov-result"'+edit:'')+'><small>'+(bracketLabels.get(m.node)??courtLabel(m,stage,columns[roundNumber-1]))+'</small><strong>'+label+(shuffleScheduled(stage)&&duration(m)!==null?' · '+clockTime(duration(m)):'')+'</strong>'+sides+(editable?'<small>'+t('Edit score','Taisyti rezultatą')+'</small>':'')+'</'+tag+'>'+(m.score?matchDetails(stage,m):'')+'</article>';

  }
  const current=columns.findIndex(ms=>ms.some(m=>!m.score));
  const body=columns.map((ms,i)=>'<div class="ov-round" '+(i===current?'data-current':'')+'><h3>'+t('Round','Ratas')+' '+(stage.rounds[i]?.originalNumber??i+1)+'</h3><div class="ov-games">'+ms.map(m=>card(m,i+1)).join('')+'</div></div>').join('');
  const pending=openEnded?'<div class="ov-round"><h3>'+t('Next round','Kitas ratas')+'</h3><div class="ov-card planned">'+t('Awaiting results','Laukiama rezultatų')+'</div></div>':'';
  const winner=complete(stage)?esc(ranked(undefined,stage).filter(x=>x.place===1).map(x=>x.r.name).join(' · ')):t('Awaiting results','Laukiama rezultatų');
  const podium='<div class="ov-round"><h3>🏆 '+t('First place','Pirmoji vieta')+'</h3><div class="ov-card">'+winner+'</div></div>';
  const mirrored=stage.format==='Elimination'&&columns.length===2&&columns[0].length===2&&columns[1].length===1;
  const semi=i=>'<div class="ov-round"><h3>'+t('Semifinal','Pusfinalis')+' '+(i+1)+'</h3>'+card(columns[0][i],1)+'</div>';
  const layout=mirrored?semi(0)+'<div class="ov-round"><h3>'+t('Final','Finalas')+'</h3>'+card(columns[1][0],2)+podium+'</div>'+semi(1):body+pending+(archived&&!complete(stage)?'':podium);
  const stageLabels=[t('Playoff Progress','Atkrintamųjų progresas'),t('Qualifying Progress','Atrankos progresas')];
  const heading=game.previous?stageLabels[Number(archived)]:t('Tournament progress','Turnyro progresas');
  return stageSwitcher(stageLabels)+'<h2>'+heading+'</h2><p class="meta">'+(archived?qualifyingProgress(stage,finished):progress)+'</p>'+(archived?'':'<p class="meta">'+estimate+'</p>')+'<div id="ov-scroll" tabindex="0" role="region" aria-label="'+t('Tournament rounds','Turnyro ratai')+'"><div id="ov-track">'+layout+'</div></div>'+fairnessSummary(stage);
}
let overviewObserver;
let qualifyingView=false;
function layoutOverview(){
  overviewObserver?.disconnect();
  const track=$('ov-track');
  if(!track)return;
  const current=track.querySelector('[data-current]');
  if(current)$('ov-scroll').scrollLeft=current.offsetLeft;
  if(!game.tree||(game.previous&&qualifyingView))return;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('aria-hidden','true');track.prepend(svg);
  const tree=game.tree;
  function connect(){
    if(!track.isConnected)return;
    const base=track.getBoundingClientRect();
    const nodes=new Map(Array.from(track.querySelectorAll('[data-node]'),el=>[Number(el.dataset.node),el.getBoundingClientRect()]));
    const lines=[];
    tree.forEach((node,id)=>{
      const end=nodes.get(id);
      for(const ref of [node.a,node.b]){
        const start=nodes.get(ref.id);
        if(!start||!end)continue;
        const reverse=start.left>end.left;
        const x=(reverse?start.left:start.right)-base.left,y=start.top+start.height/2-base.top;
        const ex=(reverse?end.right:end.left)-base.left,ey=end.top+end.height/2-base.top;
        lines.push('M'+x+' '+y+' H'+(ex+(reverse?12:-12))+' V'+ey+' H'+ex);
      }
    });
    svg.innerHTML='<path d="'+lines.join(' ')+'"/>';
  }
  connect();overviewObserver=new ResizeObserver(connect);overviewObserver.observe(track);
  track.querySelectorAll('[data-node]').forEach(card=>overviewObserver.observe(card));
}
let kingTicker;
function kingDashboard(){
  const r=game.rounds.at(-1), stats=kingResults(r), finished=complete(game);
  const final=game.rounds.length===game.limit;
  const title=final?t('Final','Finalas'):t('Qualifying round','Atrankos ratas')+' '+game.rounds.length;
  const team=id=>esc(game.names[id]);
  const button=(action,label)=>'<button data-king="'+action+'">'+label+'</button>';
  const rankings=(rows)=>'<div class="board"><table><thead><tr>'+['#',t('Pair','Pora'),t('Round','Ratas'),t('Points','Taškai'),t('Best streak','Ilgiausia serija')].map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr><td>'+row.place+'</td><td>'+team(row.id)+'</td><td>'+row.round+'</td><td>'+row.points+'</td><td>'+row.streak+'</td></tr>').join('')+'</tbody></table></div>';
  const roundTable=(r,i)=>{
    const stats=kingResults(r);
    return rankings(stats.ranking.map((id,j)=>({id,place:j+1,round:i+1,points:stats.points.get(id),streak:stats.streaks.get(id)})));
  };
  let body;
  if(tab==='standings')body='<h2>'+t('Standings','Lentelė')+'</h2>'+rankings(kingStandings(game));
  else if(tab==='overview')body='<h2>'+t('Progress','Progresas')+'</h2>'+game.rounds.map((r,i)=>'<h3>'+t('Round','Ratas')+' '+(i+1)+' · '+(r.ended?t('Finished','Baigta'):r.started===null?t('Ready','Pasiruošta'):t('In progress','Vyksta'))+'</h3>'+roundTable(r,i)).join('');
  else{
    const [king,challenger,...queue]=stats.queue;
    body='<h2>'+title+'</h2>';
    if(r.ended){
      body+=roundTable(r,game.rounds.length-1);
      if(!finished)body+='<p>'+t('Eliminated','Iškrito')+' · '+team(stats.ranking.at(-1))+'</p>'+button('next',t('Next round','Kitas ratas'));
    }else{
      body+='<p>'+ (final?t('First to '+game.target+' points, or the leader when time expires.','Laimi pirmoji '+game.target+' tšk. surinkusi pora arba pirmaujanti pora pasibaigus laikui.'):
        t('Play until time expires. There is no point target in qualifying.','Žaiskite, kol baigsis laikas. Atrankos rate taškų ribos nėra.'))+'</p>';
      body+='<p class="meta">'+t('Time remaining','Liko laiko')+' · <span id="king-time"></span></p>';
      for(const [id,role,action] of [[king,t('King’s side','Karalių pusė'),'king'],[challenger,t('Challengers · serving','Varžovai · paduoda'),'challenger']]){
        body+='<div class="match"><strong>'+role+'</strong><p>'+team(id)+' · '+stats.points.get(id)+' '+t('pts','tšk.')+'</p>'+
          (r.started===null?'':button(action,t('Rally won','Laimėtas kamuolys')+' · '+team(id)))+'</div>';
      }
      if(queue.length)body+='<p>'+t('Waiting in order','Laukia eilėje')+' · '+queue.map(team).join(' → ')+'</p>';
      body+=r.started===null?button('start',t('Start round','Pradėti ratą')):'<div id="king-expired" hidden><p>'+t('Time is up. Record the last rally if it was in play, or finish the round.','Laikas baigėsi. Įrašykite pradėto kamuolio rezultatą arba užbaikite ratą.')+'</p>'+button('finish',t('Finish round','Užbaigti ratą'))+'</div>';
    }
    if(r.rallies.length)body+=button('undo',t('Undo last rally','Atšaukti paskutinį kamuolį'));
  }
  if(finished){
    const [first,second]=stats.ranking;
    const reason=stats.points.get(first)!==stats.points.get(second)?t('Most points in the final.','Daugiausia taškų finale.'):
      stats.streaks.get(first)!==stats.streaks.get(second)?t('Tied on points. The longer scoring streak decided first place.','Taškų po lygiai. Pirmąją vietą lėmė ilgesnė taškų serija.'):
      t('Tied on points and longest streak. The earlier final starting position decided first place.','Taškų ir ilgiausios serijos rodikliai vienodi. Pirmąją vietą lėmė ankstesnė vieta finalo pradžios eilėje.');
    body+='<p class="meta">🏆 '+t('First place','Pirmoji vieta')+' · '+team(first)+'</p><p>'+reason+'</p>';
  }
  const tabs=[['matches',t('Matches','Rungtynės')],['overview',t('Progress','Progresas')],['standings',t('Standings','Lentelė')]];
  app.innerHTML=hero(game.title,nameOf(kingFormat)+' · '+t(game.names.length+' pairs','Porų skaičius: '+game.names.length))+
    '<div class="tabs">'+tabs.map(([id,label])=>'<button data-tab="'+id+'" aria-pressed="'+(id===tab)+'">'+label+'</button>').join('')+'</div><div class="panel">'+body+'</div><div class="actions"><button id="share">'+t('Export snapshot','Eksportuoti suvestinę')+'</button><button id="reset">'+t('End session','Užbaigti sesiją')+'</button></div>';
  function tick(){
    const left=Math.max(0,game.minutes*60-(r.started===null?0:Math.floor((Date.now()-r.started)/1000)));
    $('king-time').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
    if($('king-expired'))$('king-expired').hidden=left>0;
  }
  if($('king-time')){tick();if(r.started!==null)kingTicker=setInterval(tick,500);}
  app.querySelectorAll('[data-king]').forEach(b=>b.onclick=()=>{kingAction(game,b.dataset.king);storeSession();dashboard();});
  app.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;dashboard();});
  $('share').onclick=exportSnapshot;
  $('reset').onclick=endSessionDialog;
}
function dashboard(){
  clearInterval(shuffleTicker);
  clearInterval(kingTicker);
  if(game.format===kingFormat){kingDashboard();return;}
  if(needsDoublesSetup(game)){archivedDashboard();return;}
  initializeCourts();
  app.innerHTML=hero(game.title,nameOf(game.format)+' · '+(game.previous?game.order.length:game.names.length)+' '+(individual(game)?t('players','žaid.'):t('teams','kom.'))+' · '+game.courts+' '+t(game.courts===1?'court':'courts','aikšt.'))+'<div class="tabs">'+['matches','overview','standings'].map((v,i)=>'<button data-tab="'+v+'" aria-pressed="'+(tab===v)+'">'+[t('Matches','Rungtynės'),t('Progress','Progresas'),t('Standings','Lentelė')][i]+'</button>').join('')+'</div><div class="panel">'+(tab==='matches'?matches():tab==='overview'?overview():standingsView())+'</div><div class="actions"><button id="share">'+t('Export snapshot','Eksportuoti suvestinę')+'</button><button id="reset">'+t('End session','Užbaigti sesiją')+'</button></div>';
  if(app.querySelector('[data-since],[data-until]')){
    refreshClocks();
    shuffleTicker=setInterval(refreshClocks,1000);
  }
  layoutOverview();
  stageActions();
  app.querySelectorAll('[data-stage]').forEach(button=>button.onclick=()=>{
    qualifyingView=button.dataset.stage==='1';dashboard();
    app.querySelector('[data-stage][aria-pressed=true]').focus();
  });
  app.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;dashboard();});
  app.querySelectorAll('[data-score]').forEach(form=>bindScoreForm(form,false));
  app.querySelectorAll('[data-start-info]').forEach(button=>button.onclick=()=>modal('<h2>'+t('Start now','Pradėti dabar')+'</h2><p>'+
    (shuffleScheduled(game)?t('Start now starts the timer for these pairs. Save score stops it. If you see a suggested break, you can wait or start immediately.',
      'Paspaudus „Pradėti dabar“, įjungiamas šių porų laikmatis. Įrašius rezultatą jis sustabdomas. Jei siūloma pertrauka, galite palaukti arba pradėti iškart.'):
    t('Start now opens scoring for the pairs shown on this court. If they need more rest, you can start the match later.',
      'Pasirinkus „Pradėti dabar“, galima įrašyti šios aikštelės porų rezultatą. Jei žaidėjams reikia daugiau poilsio, rungtynes galite pradėti vėliau.'))+'</p>'));
  app.querySelectorAll('[data-start]').forEach(button=>button.onclick=()=>{
    const {court,next}=courtDesk().courts[Number(button.dataset.start)-1];
    if(!next)return;
    if(next.round===game.rounds.length){game.rounds.push(game.nextDraw);delete game.nextDraw;}
    if(shuffleScheduled(game)){
      if(!startShuffleMatch(game,next))return;
    }else{
      next.match.onCourt=court;
      next.match.draftScore??=['0','0'];
    }
    storeSession();
    dashboard();
  });
  app.querySelectorAll('[data-edit-match]').forEach(button=>button.onclick=()=>{
    const r=Number(button.dataset.editRound),index=Number(button.dataset.editMatch);
    modal('<h2>'+t('Correct score','Taisyti rezultatą')+'</h2><p>'+t('Round','Ratas')+' '+(r+1)+'</p>'+
      scoreForm({round:r,index,match:game.rounds[r].matches[index]},true));
    bindScoreForm($('info').querySelector('form'),true);
  });
  $('reset').onclick=endSessionDialog;
  $('share').onclick=exportSnapshot;
}
function bindScoreForm(form,correction){
  const r=Number(form.dataset.round),index=Number(form.dataset.score),match=game.rounds[r].matches[index];
  showScoreValidity(form);
  function update(){
    showScoreValidity(form);
    if(!correction){
      match.draftScore=Array.from(form.querySelectorAll('input'),input=>input.value);
      storeSession();
    }
  }
  form.oninput=update;
  form.querySelectorAll('[data-step]').forEach(step=>step.onclick=()=>{
    const input=step.parentElement.querySelector('input');
    if(step.dataset.step==='1')input.stepUp();else input.stepDown();
    update();
  });
  form.onsubmit=event=>{
    event.preventDefault();
    if(!showScoreValidity(form,true))return;
    const score=Array.from(form.querySelectorAll('input'),x=>x.valueAsNumber);
    try{
      if(correction)game=correctedResult(game,r,index,score);
      else{
        saveScore(game,index,score,r);
        delete match.draftScore;
      }
    }catch(error){
      const feedback=form.querySelector('.score-feedback');
      feedback.classList.add('error');
      feedback.textContent=error.message==='dependent'?
        t('This would change a match already started in round ','Ši pataisa pakeistų jau pradėtas rungtynes. Ratas ')+error.round+' · '+error.match.sides.map(side=>sideName(side)).join(' vs '):scoreRule();
      return;
    }
    if(game.format==='Last One Standing'&&!complete(game)&&game.rounds.at(-1).matches.every(m=>m.score))advance(game);
    if(correction)$('dialog').close();
    persist();
    dashboard();
  };
}
function endSessionDialog(){
  modal('<h2>'+t('End session?','Užbaigti sesiją?')+'</h2><p>'+
    t('Matches and scores will be cleared.','Rungtynės ir rezultatai bus ištrinti.')+'</p>'+
    '<label class="field-heading"><input type="checkbox" id="keep-roster" '+(savedRoster?'checked':'')+'> '+
    t('Save the player list on this device for next time','Išsaugoti žaidėjų sąrašą šiame įrenginyje kitam kartui')+'</label>'+
    '<p role="alert" id="roster-error"></p><button id="clear" class="primary">'+t('End session','Užbaigti sesiją')+'</button>');
  $('clear').onclick=()=>{
    const roster=game.previous||game;
    const names=$('keep-roster').checked?(roster.teamRoster?.flat()??roster.names).join('\n'):'';
    try {
      if(names)localStorage.setItem(rosterKey,names);
      else if(savedRoster||localStorage.getItem(rosterKey))localStorage.removeItem(rosterKey);
    } catch {
      if(names||savedRoster){
        $('roster-error').textContent=t('Could not update the saved list. Check your browser storage settings.','Nepavyko atnaujinti išsaugoto sąrašo. Patikrinkite naršyklės saugyklos nustatymus.');
        return;
      }
    }
    savedRoster=names;
    draft.names=names;
    draft.title='';
    game=null;
    persist();
    $('dialog').close();
    render();
  };
}
function stageActions(){
  if(!game.version)return;
  const actions=app.querySelector('.actions');
  if(knockout(game.format)&&!game.previous&&!game.pairPlayers&&game.rounds.every(r=>r.matches.every(m=>!m.score))){
    const edit=document.createElement('button');
    edit.textContent=t('Set up doubles pairs','Sudaryti dvejetų poras');
    actions.append(edit);
    edit.onclick=()=>{
      draft={...draft,format:game.format,title:game.title,names:game.names.join('\n'),courts:game.courts,target:game.target,bronze:game.bronze,solo:false};
      game=null;persist();render();$('names').focus();
    };
  }
  if(game.format==='Swiss System'&&game.rounds.length===1&&game.rounds[0].matches.some(m=>!m.score)){
    const join=document.createElement('button');join.textContent=t('Late check-in','Naujas dalyvis');actions.append(join);
    join.onclick=()=>{modal('<label>'+t('First partner','Pirmas porininkas')+'<input id="late" maxlength="48"></label><label>'+t('Second partner','Antras porininkas')+'<input id="partner" maxlength="48"></label><button id="join">'+t('Add','Pridėti')+'</button><p id="member-error"></p>');bindCheckIn();};
  }
  if(game.format==='Monster-DYP'){
    if(complete(game)){const extend=document.createElement('button');extend.textContent=t('Draw another round','Pridėti ratą');actions.append(extend);extend.onclick=()=>{game.limit++;try{advance(game);round=game.rounds.length-1;}catch{game.limit--;modal('<p>'+t('Four active players required.','Reikia keturių aktyvių žaidėjų.')+'</p>');}persist();dashboard();};}
    if(game.members&&tab!=='standings'){
      const extra=coverageRounds(game);
      if(extra.length){
        const note=document.createElement('div');
        note.className='coverage';
        const remaining=game.rounds.filter(r=>r.matches.some(m=>!m.score)).length;
        note.textContent=t('Rounds left','Liko ratų')+' · '+remaining+' · '+
          t('Suggested extra rounds to cover all active partners','Papildomi ratai, kad visi aktyvūs žaidėjai sužaistų poroje')+' · '+extra.length+
          ' ('+t('matches','rungtynių')+' · '+extra.flatMap(r=>r.matches).length+'). ';
        const add=document.createElement('button');
        add.textContent=t('Add suggested rounds','Pridėti siūlomus ratus');
        add.onclick=()=>{
          game.rounds.push(...extra);game.limit=game.rounds.length;
          persist();dashboard();
        };
        note.append(add);
        actions.before(note);
      }
    }
    const button=document.createElement('button');button.textContent=t('Manage players','Valdyti žaidėjus');actions.append(button);button.onclick=managePlayers;
  }
  if(!qualifyingReady(game))return;
  const panel=document.createElement('section');
  panel.className='panel playoff-settings';
  actions.after(panel);
  const players=individual(game)?eligibleStandings(game):null;
  const eligible=players?.length;
  if(players&&eligible<4){
    const heading=document.createElement('h2');
    heading.textContent=t('Playoffs unavailable','Atkrintamosios negalimos');
    const note=document.createElement('p');
    const count=t('Eligible players','Galintys žaisti žaidėjai')+' · '+eligible+'. ';
    note.textContent=count+t('At least four players are needed to form two pairs.','Dviem poroms sudaryti reikia bent keturių žaidėjų.');
    panel.append(heading,note);
  }
  if(players&&complete(game)){
    const winners=ranked().filter(row=>row.place===1).map(row=>row.r.name);
    const result=document.createElement('p');
    result.textContent='🏆 '+new Intl.ListFormat(lang).format(winners)+' '+(winners.length===1
      ? t('finished first in the final standings.','galutinėje lentelėje užėmė pirmąją vietą.')
      : t('share first place in the final standings.','galutinėje lentelėje dalijasi pirmąja vieta.'));
    panel.append(result);
  }
  if(players&&eligible<4)return;
  const title=t('Optional playoffs','Papildomos atkrintamosios');
  const explanation=complete(game)?t('You can award first place from the final standings or use those standings to seed a playoff for the title.',
    'Pirmąją vietą galite skirti pagal galutinę lentelę arba pagal ją išskirstyti dalyvius atkrintamosioms dėl titulo.'):t('You can play all scheduled rounds and award first place from the standings. To finish sooner, you can start playoffs early once the current matches are complete. The current standings seed the playoffs, and the playoff results decide the title.',
    'Galite sužaisti visus suplanuotus ratus ir skirti pirmąją vietą pagal rezultatų lentelę. Jei norite turnyrą užbaigti anksčiau, pasibaigus einamosioms rungtynėms galite pradėti atkrintamąsias. Dalyviai išskirstomi pagal dabartinę lentelę, o nugalėtoją lemia atkrintamųjų rezultatai.');
  panel.insertAdjacentHTML('afterbegin','<h2>'+title+'</h2><p>'+explanation+'</p>');
  const formatNotes={
    'Elimination':t('One loss ends a pair’s run for the title. The pair that wins the final takes first place.','Pralaimėjusi pora pasitraukia iš kovos dėl titulo. Finalą laimėjusi pora užima pirmą vietą.'),
    'Double Elimination':t('A first loss sends a pair to the lower bracket. The upper and lower bracket winners play one final for the title.','Pirmą kartą pralaimėjusi pora pereina į apatinę lentelę. Viršutinės ir apatinės lentelių laimėtojos susitinka viename finale.'),
    'Direct Playoffs':t('Play one round for places. Teams ranked 1 and 2 play for first place, teams 3 and 4 play for third, and so on. An unpaired team keeps its place.','Žaidžiamas vienas ratas dėl vietų. 1 ir 2 komandos žaidžia dėl pirmos vietos, 3 ir 4 – dėl trečios ir t. t. Varžovės neturinti komanda išlaiko savo vietą.'),
    'Lord Have Mercy':t('Winning players advance. When two winning pairs meet, they swap partners. The two players who win the final share first place.','Laimėję žaidėjai patenka į kitą ratą. Kai susitinka dvi laimėjusios poros, jos apsikeičia porininkais. Abu finalą laimėję žaidėjai dalijasi pirmąja vieta.')
  };
  const formats=playoffs.filter(f=>f!=='Lord Have Mercy'||individual(game)).map(f=>[f,nameOf(f),formatNotes[f]]);
  const seeds=[
    ['ends',t('Highest + lowest','Pirmas + paskutinis'),t('Pair first with last, then work inward.','Pirmas žaidžia su paskutiniu, antras su priešpaskutiniu ir t. t.'),['1 + 10','2 + 9','3 + 8','4 + 7','5 + 6']],
    ['middle',t('Highest + middle','Pirmas + vidurinis'),t('Pair the top five with the bottom five in rank order.','Pirmi penki žaidėjai iš eilės poruojami su likusiais penkiais.'),['1 + 6','2 + 7','3 + 8','4 + 9','5 + 10']],
    ['adjacent',t('First + second','Pirmas + antras'),t('Pair neighbors in the standings.','Poros sudaromos iš gretimas vietas užėmusių žaidėjų.'),['1 + 2','3 + 4','5 + 6','7 + 8','9 + 10']],
    ['half-random',t('First half + random','Pirma pusė + atsitiktinis'),t('Each of the top five draws a partner from the bottom five. One possible draw follows.','Kiekvienam iš pirmų penkių žaidėjų burtai skiria porininką iš likusių penkių. Vienas galimas derinys.'),['1 + 8','2 + 10','3 + 6','4 + 9','5 + 7']],
    ['random',t('Random teams','Atsitiktinės poros'),t('Draw partners from all ten players. One possible draw follows.','Visų dešimties žaidėjų poros sudaromos burtais. Vienas galimas derinys.'),['1 + 3','2 + 8','4 + 10','5 + 6','7 + 9']]
  ];
  function selectField(id,label,options){
    return '<div>'+fieldHeading(id,label)+'<select id="'+id+'">'+options.map(([value,name])=>'<option value="'+esc(value)+'">'+esc(name)+'</option>').join('')+'</select></div>';
  }
  if(players){
    const max=eligible-eligible%2;
    const sizes=Array.from({length:max/2-1},(_,i)=>{
      const n=max-2*i;
      return [n,t('Top '+n+' of '+eligible,'Pirmi '+n+' iš '+eligible)];
    });
    panel.insertAdjacentHTML('beforeend',selectField('playoff-count',t('Playoff players','Atkrintamųjų žaidėjai'),sizes)+
      '<div id="playoff-roster" role="status"></div>');
  }
  panel.insertAdjacentHTML('beforeend',selectField('playoff-format',t('Playoff format','Atkrintamųjų formatas'),formats)+
    (individual(game)?selectField('playoff-seed',t('How to form pairs','Kaip sudaryti poras'),seeds):'')+
    '<div class="playoff-fields">'+selectField('playoff-courts',t('Courts','Aikštelės'),[])+
      '<div>'+fieldHeading('playoff-target',t('Winning score','Taškai pergalei'))+
      '<input id="playoff-target" type="number" inputmode="numeric" min="1" max="99" required aria-describedby="playoff-target-error"></div>'+
      '<div>'+fieldHeading('playoff-minutes',t('Minutes per match','Minutės rungtynėms'))+
      '<input id="playoff-minutes" type="number" inputmode="numeric" min="1" max="240" required aria-describedby="playoff-minutes-error"></div></div>'+
    '<p class="error" id="playoff-target-error" role="alert" hidden>'+t('Enter a whole number from 1 to 99 for the winning score.',
      'Įveskite pergalei reikalingą taškų skaičių nuo 1 iki 99. Skaičius turi būti sveikasis.')+'</p>'+
    '<p class="error" id="playoff-minutes-error" role="alert" hidden>'+t('Enter a whole number of minutes from 1 to 240.',
      'Įveskite sveikąjį minučių skaičių nuo 1 iki 240.')+'</p>'+
    '<div id="playoff-bronze-field">'+fieldHeading('playoff-bronze',t('Play for third place','Žaisti dėl trečios vietos'),'<input type="checkbox" id="playoff-bronze"> ')+'</div>'+
    '<p id="playoff-estimate" role="status"></p><button id="start-playoffs">'+t('Start playoffs','Pradėti atkrintamąsias')+'</button>');
  const select=$('playoff-format'),seed=$('playoff-seed'),bronze=$('playoff-bronze-field'),box=$('playoff-bronze'),start=$('start-playoffs');
  const count=$('playoff-count'),courts=$('playoff-courts'),target=$('playoff-target'),minutes=$('playoff-minutes');
  target.value=game.playoffTarget??game.target;
  minutes.value=game.playoffMinutes??game.minutes??15;
  if(count&&Array.from(count.options).some(option=>Number(option.value)===game.playoffPlayerCount)){
    count.value=String(game.playoffPlayerCount);
  }
  bindFieldHelp(panel,id=>{
    if(id==='playoff-count')return '<p>'+esc(playoffPlayerGuide())+'</p>';
    if(id==='playoff-courts')return '<p>'+t('Choose how many courts to use for playoffs. On one court, matches run one at a time. Matches on different courts can run together.',
      'Pasirinkite, kiek aikštelių naudosite atkrintamosioms. Vienoje aikštelėje rungtynės vyks vienos po kitų. Skirtingose aikštelėse rungtynės gali vykti vienu metu.')+'</p>';
    if(id==='playoff-target')return '<p>'+t('This score applies to every playoff match. Win by at least two points. For example, when playing to 11, a score of 11–10 means play continues. Update Minutes per match separately if you expect shorter or longer matches.',
      'Ši taškų riba taikoma visoms atkrintamųjų rungtynėms. Pergalei reikia bent dviejų taškų persvaros. Pavyzdžiui, žaidžiant iki 11 taškų, esant rezultatui 11–10 žaidžiama toliau. Jei rungtynės truks trumpiau ar ilgiau, pakeiskite reikšmę lauke „Minutės rungtynėms“.')+'</p>';
    if(id==='playoff-minutes')return '<p>'+t('Enter the time you expect one playoff match to take. For example, if you switch from 21 to 11 points and expect each match to take 8 minutes, enter 8. This updates the estimate in Progress without setting a time limit.',
      'Įveskite numatomą vienų atkrintamųjų rungtynių trukmę minutėmis. Pavyzdžiui, jei vietoj 21 taško žaisite iki 11 ir tikitės, kad rungtynės truks 8 minutes, įveskite 8. Skiltyje „Progresas“ bus atnaujinta numatoma trukmė. Žaidimo laikas neribojamas.')+'</p>';
    if(id==='playoff-bronze')return '<p>'+esc(t(...fieldNotes.bronze))+'</p>';
    const intro='<p>'+t('The playoff draw uses the current qualifying standings. Each playoff match starts at 0–0. You can still view the qualifying standings during the playoffs.',
      'Atkrintamųjų dalyviai išskirstomi pagal dabartines atrankos vietas. Kiekvienos atkrintamųjų rungtynės prasideda rezultatu 0–0. Atrankos lentelę galite peržiūrėti ir per atkrintamąsias.')+'</p>';
    if(id==='playoff-format')return intro+formats.map(([,label,note])=>'<p><strong>'+esc(label)+'</strong><br>'+esc(note)+'</p>').join('');
    return intro+'<table class="pairing-examples"><caption>'+t('Example with 10 players. Numbers show the order of the selected players in Standings.','Pavyzdys su 10 žaidėjų. Skaičiai rodo pasirinktų žaidėjų eilės tvarką lentelėje.')+
      '</caption><thead><tr><th scope="col">'+t('Pairing option','Porų sudarymo būdas')+'</th><th scope="col">'+t('How the five pairs are formed','Kaip sudaromos penkios poros')+'</th></tr></thead><tbody>'+
      seeds.map(([,label,note,pairs])=>'<tr><th scope="row">'+esc(label)+'</th><td>'+esc(note)+'<br>'+pairs.map(pair=>'<span>'+pair+'</span>').join(', ')+'</td></tr>').join('')+'</tbody></table>';

  });
  if(!complete(game)){
    const early=document.createElement('p');
    if(shuffleScheduled(game)){
      const matches=game.rounds.flatMap(r=>r.matches);
      const saved=matches.filter(m=>m.score).length;
      early.textContent=t('Starting playoffs now ends qualifying. All saved results count.',
        'Pradėjus atkrintamąsias atranka baigsis. Įskaitomi visi įrašyti rezultatai.')+' '+
        t('Saved matches','Įrašyta rungtynių')+' · '+saved+' / '+matches.length+' · '+
        t('Matches to skip','Bus praleista rungtynių')+' · '+(matches.length-saved);
    }else{
      early.textContent=t('Starting playoffs now ends qualifying early. The current standings determine the playoff draw.','Jei pradėsite atkrintamąsias dabar, atranka baigsis anksčiau. Atkrintamųjų dalyviai bus išskirstyti pagal dabartinę lentelę.');
    }
    start.before(early);
  }
  const drawOptions=()=>({playerCount:count?Number(count.value):undefined,courts:Number(courts.value),
    minutes:minutes.valueAsNumber,bronze:!bronze.hidden&&box.checked});
  const syncOptions=()=>{
    const size=count?Number(count.value):undefined;
    const maxCourts=Math.floor(players?size/4:game.order.length/2);
    if(courts.options.length!==maxCourts){
      courts.replaceChildren(...Array.from({length:maxCourts},(_,i)=>new Option(String(i+1),String(i+1))));
      courts.value=String(Math.min(maxCourts,game.playoffCourts??game.courts));
    }
    if(players){
      const selected=players.slice(0,size);
      const tied=size<eligible&&selected.at(-1).keys.join('|')===players[size].keys.join('|');
      $('playoff-roster').innerHTML='<b>'+t('Advancing','Į atkrintamąsias patenka')+'</b> · '+
        selected.map(row=>esc(row.name)).join(', ')+
        (tied?'<small>'+t('Players are tied at the cutoff. The order in Standings decides who advances.',
          'Ties atrankos riba keli žaidėjai dalijasi vieta. Kas pateks į atkrintamąsias, lemia eilės tvarka lentelėje.')+'</small>':'');
    }
    bronze.hidden=!['Elimination','Lord Have Mercy'].includes(select.value)||(players?size<8:game.order.length<4);
    const estimate=$('playoff-estimate');
    start.disabled=!target.validity.valid||!minutes.validity.valid;
    estimate.hidden=!minutes.validity.valid;
    if(estimate.hidden)return;
    // Estimate without drawing random partners before the organizer starts the playoff.
    const preview=startPlayoff(game,select.value,drawOptions());
    const {waves,parallel,totalMatches}=courtWaves(preview);
    const duration=waves*preview.minutes+parallel*(preview.extraMinutes??0);
    estimate.textContent=t('Estimated playoff time','Numatoma atkrintamųjų trukmė')+' · ≈ '+formatDuration(duration)+
      ' · '+t('Total matches','Iš viso rungtynių')+' · '+totalMatches;
  };
  for(const [input,key] of [[target,'playoffTarget'],[minutes,'playoffMinutes']]){
    input.oninput=()=>{
      const valid=input.validity.valid;
      input.setAttribute('aria-invalid',String(!valid));
      $(input.id+'-error').hidden=valid;
      if(valid){
        game[key]=input.valueAsNumber;
        storeSession();
      }
      syncOptions();
    };
  }
  if(count)count.onchange=()=>{
    game.playoffPlayerCount=Number(count.value);
    storeSession();
    syncOptions();
  };
  courts.onchange=()=>{
    game.playoffCourts=Number(courts.value);
    storeSession();
    syncOptions();
  };
  select.onchange=syncOptions;
  box.onchange=syncOptions;
  if(seed)seed.onchange=syncOptions;
  syncOptions();
  start.onclick=()=>{try{const previous={...game,plannedMatchCount:overviewRounds(game).flat().length};game=startPlayoff(previous,select.value,{...drawOptions(),target:target.valueAsNumber,seeding:seed?.value});qualifyingView=false;round=0;tab='matches';persist();dashboard();}catch(err){modal('<p>'+(err.message==='pairs'?t('Doubles playoffs need at least four eligible players and an even count.','Atkrintamosioms dvejetų varžyboms reikia lyginio dalyvių skaičiaus (bent keturių).'):t('Check the number of eligible players.','Patikrinkite galinčių žaisti dalyvių skaičių.'))+'</p>');}};
}
function managePlayers(){
  const options=game.names.map((name,id)=>'<option value="'+id+'">'+esc(name)+'</option>').join('');
  modal('<h2>'+t('Players','Žaidėjai')+'</h2><p>'+t('Roster changes redraw rounds that have not started. A late arrival can fill a match with resting players.','Pasikeitus dalyviams iš naujo sudaromi dar nepradėti ratai. Naujokas gali žaisti su besiilsinčiais.')+'</p><select id="member">'+options+'</select><select id="status-choice"></select><button id="apply">'+t('Save status','Išsaugoti būseną')+'</button><label>'+t('Late check-in','Naujas dalyvis')+'<input id="late" maxlength="48"></label><button id="join">'+t('Add player','Pridėti žaidėją')+'</button><p id="member-error"></p>');
  const states=[['',t('Playing','Žaidžia')],['paused',t('Paused','Pauzė')],['removed',t('Withdrawn','Pasitraukė')]];
  states.forEach(([v,label])=>$('status-choice').add(new Option(label,v)));
  const sync=()=>{const status=game.members?.[$('member').value]?.status||'';$('status-choice').value=status;$('apply').disabled=status==='removed';};
  $('member').onchange=sync;sync();
  $('apply').onclick=()=>{const id=$('member').value;if((game.members?.[id]?.status||'')===$('status-choice').value){$('dialog').close();return;}game.members??={};game.members[id]={...game.members[id],status:$('status-choice').value};planShuffle(game,true);round=Math.min(round,game.rounds.length-1);persist();$('dialog').close();dashboard();};
  bindCheckIn();
}
function bindCheckIn(){
  $('join').onclick=()=>{try{checkIn(game,$('late').value,$('partner')?.value);planShuffle(game,true);persist();$('dialog').close();dashboard();}catch{$('member-error').textContent=t('Enter a unique name. Maximum 64 players.','Įveskite unikalų vardą. Iki 64 žaidėjų.');}};
}
function exportSnapshot(){
  const lines=[game.title,new Date().toLocaleString(lang)];
  function appendStage(stage,heading){
    lines.push('',[heading,nameOf(stage.format)].filter(Boolean).join(' · '));
    if(stage.format===kingFormat){
      for(const row of kingStandings(stage))lines.push(row.place+'. '+row.name+' · '+t('Round','Ratas')+' '+row.round+' · '+row.points+' '+t('points','tšk.'));
      stage.rounds.forEach((r,i)=>{
        lines.push('',t('Round','Ratas')+' '+(i+1));
        const stats=kingResults(r);
        for(const id of stats.ranking)lines.push(stage.names[id]+' · '+stats.points.get(id)+' '+t('points','tšk.')+' · '+t('Best streak','Ilgiausia serija')+' '+stats.streaks.get(id));
      });
      return;
    }
    if(stage===game.previous)lines.push(qualifyingProgress(stage,stage.rounds.flatMap(r=>r.matches).filter(m=>m.score).length));
    lines.push('',t('Standings','Lentelė'),rule(stage));
    for(const [index,ids] of (stage.groups??[undefined]).entries()){
      if(ids)lines.push(t('Group','Grupė')+' '+(index+1));
      ranked(ids,stage).forEach(({r,place})=>lines.push(place+'. '+r.name+' · '+r.wins+' '+t('wins','perg.')+' · '+r.points+' '+t('points','tšk.')+' · Δ '+r.diff));
    }
    stage.rounds.forEach((r,i)=>{
      lines.push('',t('Round','Ratas')+' '+(r.originalNumber??i+1));
      for(const m of r.matches)lines.push(courtLabel(m,stage,r.matches)+' | '+m.sides.map(side=>side.map(id=>stage.names[id]).join(' / ')).join(' vs ')+' | '+(m.score?.join(' – ')||'—')+
        (duration(m)===null?'':' | '+new Date(m.startedAt).toISOString()+' – '+new Date(m.finishedAt).toISOString()+' · '+clockTime(duration(m))));
      if(r.rest.length)lines.push(t('Resting this round','Ilsisi šiame rate')+' · '+r.rest.map(id=>stage.names[id]).join(', '));
    });
  }
  if(game.previous)appendStage(game.previous,t('Qualifying','Atranka'));
  appendStage(game,game.previous?t('Playoffs','Atkrintamosios'):'');
  const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='BeachVolley.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function render(){clearInterval(shuffleTicker);clearInterval(kingTicker);overviewObserver?.disconnect();$('help').textContent=t('Manual','Vadovas');$('help').setAttribute('aria-label',t('Tournament manual','Turnyro vadovas'));document.documentElement.lang=lang;$('lang').textContent=lang==='en'?'LT':'EN';game?dashboard():setup();status();}
$('lang').onclick=()=>{lang=lang==='en'?'lt':'en';try{sessionStorage.setItem('bv.lang',lang);}catch{}render();};
function openManual(){
  const selected=modeKey(game?.format || draft.format);
  const title=t('Tournament manual','Turnyro vadovas');
  const option=f=>'<option value="'+esc(f)+'" '+(f===selected?'selected':'')+'>'+esc(nameOf(f))+'</option>';
  const groups=[...formatGroups,{en:'Additional playoffs',lt:'Papildomos atkrintamosios',formats:manualFormats.filter(f=>!modes[f])}];
  const options=groups.map(group=>'<optgroup label="'+esc(group[lang])+'">'+group.formats.map(option).join('')+'</optgroup>').join('');
  const scoring=t('Each match is one set. Save its final score in Matches. With a target of 21, 21–19 ends the set. At 20–20, play continues until one pair leads by two, for example 23–21. Saving updates Progress and Standings.',
    'Rungtynes sudaro vienas setas. Galutinį rezultatą įrašykite skiltyje „Rungtynės“. Žaidžiant iki 21, rezultatas 21–19 užbaigia setą. Esant 20–20, žaidžiama, kol viena pora pirmaus dviem taškais, pavyzdžiui, 23–21. Įrašius rezultatą, atnaujinamos skiltys „Progresas“ ir „Lentelė“.');
  const timing=t('A group is a set of matches scheduled at the same time within a round. With 8 players and 2 courts, both matches fit in one group, so only the court is shown. With 1 court, Group 1 plays first and Group 2 follows. Group numbering starts again each round. The time estimate adds one match duration per group, plus the extra minutes you entered whenever several courts play together. In Last One Standing the number of rounds depends on who survives.',
    'Rungtynių grupę sudaro to paties rato rungtynės, suplanuotos žaisti vienu metu. Jei žaidžia 8 žaidėjai dviejose aikštelėse, abejos rungtynės telpa į vieną grupę, todėl rodoma tik aikštelė. Jei aikštelė viena, pirmiausia žaidžia 1 grupė, tada – 2 grupė. Kiekviename rate grupės numeruojamos iš naujo. Skaičiuojant trukmę, kiekvienai grupei skiriama vienų rungtynių trukmė. Kai žaidžiama keliose aikštelėse vienu metu, pridedamos jūsų nurodytos papildomos minutės. Išlikimo turnyro ratų skaičius priklauso nuo to, kiek dalyvių dar turi gyvybių.');
  modal('<div class="manual"><h2 id="manual-title">'+title+'</h2><label>'+t('Tournament format','Turnyro formatas')+'<select id="manual-format">'+options+'</select></label><div id="manual-rules"></div><details id="manual-set-rules"><summary>'+t('Scores, rounds and courts','Rezultatai, ratai ir aikštelės')+'</summary><p>'+scoring+'</p><p>'+timing+'</p></details><details><summary>'+t('Session and offline use','Sesija ir naudojimas be interneto')+'</summary><p>'+t('Keep this tab open during play. Scores survive a refresh. End session clears the tournament. Export a snapshot to share a copy of the results.','Žaisdami laikykite kortelę atvertą. Atnaujinus puslapį rezultatai išlieka. Užbaigus sesiją turnyras išvalomas. Rezultatais galite dalytis eksportavę suvestinę.')+'</p><p>'+t('On iPhone, use Safari → Share → Add to Home Screen. On Android, choose Install app in the browser menu. Open once online and wait for “Available offline”.','„iPhone“: „Safari“ → Dalytis → Į pradžios ekraną. „Android“ naršyklės meniu pasirinkite diegimą. Pirmą kartą prisijunkite prie interneto ir palaukite užrašo „Veikia be interneto“.')+'</p></details></div>');
  const picker=$('manual-format');
  const update=()=>{
    $('manual-set-rules').hidden=picker.value===kingFormat;
    $('manual-rules').innerHTML=formatInstructions(picker.value,lang).map(line=>'<p>'+esc(line)+'</p>').join('')+playoffGuide(picker.value);
  };
  picker.onchange=update;update();
  $('dialog').setAttribute('aria-labelledby','manual-title');
  $('dialog').addEventListener('close',()=>$('dialog').removeAttribute('aria-labelledby'),{once:true});
}
$('help').onclick=openManual;
if(game?.format==='Monster-DYP')persist();
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{ready=true;status();}).catch(()=>{});
