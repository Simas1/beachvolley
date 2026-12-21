import {modes} from './modes.mjs';

const leagueRanking = [
  'A win earns 2 match points and a loss earns 0. Ties on match points go first to wins minus losses, then to rally points scored minus rally points conceded across all matches. Entries still tied share the place.',
  'Už pergalę skiriami 2 turnyro taškai, už pralaimėjimą – 0. Surinkus vienodai taškų, pirmiausia lyginamas pergalių ir pralaimėjimų skirtumas, tada visų pelnytų ir praleistų žaidimo taškų skirtumas. Sutapus ir šiems rodikliams, dalijamasi vieta.'
];
const bye = [
  'If a team rests, it normally earns 0 points. With “Count a rest round as a win”, the rest counts as a win worth 2 points. At a winning score of 21, the app credits a 21–11 result for point difference. At other targets, the losing score is half the target rounded up.',
  'Besisiilsinti komanda paprastai taškų negauna. Pasirinkus „Poilsio ratą įskaityti kaip pergalę“, jai įskaitoma pergalė ir 2 taškai. Žaidžiant iki 21, taškų skirtumui įskaitomas rezultatas 21–11. Pasirinkus kitą ribą, pralaimėjusios pusės taškai lygūs pusei ribos, suapvalintai aukštyn.'
];
const fixed = [
  'Enter one player per line. The first two form a team, then the next two, and so on. Partners stay together for the tournament.',
  'Įrašykite po vieną žaidėją eilutėje. Pirmi du sudaro komandą, kiti du – kitą. Poros išlieka tos pačios visą turnyrą.'
];
const bracketPlaces = [
  'The final gives first and second place. A third-place match, when scheduled, gives third and fourth. Other entries are ranked by the last round they played. Entries with identical ranking values share a place.',
  'Finalas lemia pirmąją ir antrąją vietas. Jei žaidžiama dėl trečios vietos, tos rungtynės lemia trečiąją ir ketvirtąją vietas. Kiti dalyviai rikiuojami pagal paskutinį žaistą ratą. Sutapus rodikliams, dalijamasi vieta.'
];

const calculations = {
  'King of the Court':[fixed,
    [modes['King of the Court'].summary.en,modes['King of the Court'].summary.lt],
    [modes['King of the Court'].details.en,modes['King of the Court'].details.lt],
    ['In Matches, tap Start round before the first serve. After each rally, tap Rally won beside the winning pair. For example, if you have 4 points and win as challengers, you move across with 4. Win the next rally on the king’s side and you have 5.',
     'Skiltyje „Rungtynės“ prieš pirmą padavimą spauskite „Pradėti ratą“. Po kiekvieno kamuolio spauskite „Laimėtas kamuolys“ prie jį laimėjusios poros. Pavyzdžiui, jei turite 4 taškus ir laimite varžovų pusėje, pereinate į karalių pusę su tais pačiais 4 taškais. Ten laimėję kitą kamuolį jau turėsite 5.'],
    ['After each timed qualifying round the lowest pair drops out. The survivors start in ranking order with zero points. With two or three pairs you start directly in the final. The first pair to reach the final target wins, or the leader wins when time expires. Ties go to the longest scoring streak in that round, then to the pair earlier in that round’s starting order.',
     'Po kiekvieno atrankos rato iškrinta paskutinė pora. Likusios poros kitą ratą pradeda pagal užimtas vietas, nuo nulio taškų. Jei yra dvi arba trys poros, iškart žaidžiamas finalas. Laimi pirmoji finalo taškų ribą pasiekusi pora arba daugiausia taškų surinkusi pora pasibaigus laikui. Esant lygiosioms, lemia ilgiausia to rato iš eilės pelnytų taškų serija, paskui – ankstesnė vieta rato pradžios eilėje.']],
  'Monster-DYP': [
    ['When a court and all four players are free, the court card shows both pairs. Tap Start now to start that match. After three matches in a row, a countdown suggests how long to rest if another match cannot go first. You can still start immediately.',
     'Kai aikštelė ir visi keturi žaidėjai laisvi, aikštelės kortelėje rodomos abi poros. Norėdami pradėti šias rungtynes, spauskite „Pradėti dabar“. Po trejų rungtynių iš eilės, jei nėra kitų tinkamų rungtynių, laikmatis rodo, kiek dar rekomenduojama pailsėti. Pradėti galite iškart.'],
    ['Match time runs from Start tournament for the opening matches, or Start now for later matches, until you save the score. In Progress, open a player in Fairness summary to see partners and breaks. Rest runs from a saved score to the next start. A break of at least half the configured match length resets the streak.',
     'Pirmųjų rungtynių laikas skaičiuojamas nuo paspaudimo „Pradėti turnyrą“, kitų – nuo „Pradėti dabar“ iki rezultato įrašymo. Skiltyje „Progresas“ išskleiskite žaidėjo eilutę suvestinėje „Žaidimo balansas“ ir matysite porininkus bei pertraukas. Poilsis skaičiuojamas nuo rezultato įrašymo iki kitų rungtynių pradžios. Bent pusės nustatytos rungtynių trukmės pertrauka nutraukia seriją.'],
    ['Roster changes redraw unopened rounds. The draw takes all retained pairs into account, even in later rounds. If any active partners would still be missing, you can add the suggested extra rounds. A repeat may be needed to complete a doubles match.',
     'Pasikeitus dalyviams iš naujo sudaromi nepradėti ratai. Atsižvelgiama į visas išsaugotas poras, net ir vėlesniuose ratuose. Jei kai kurioms aktyvių žaidėjų poroms vis dar trūks rungtynių, galite pridėti siūlomus papildomus ratus. Kad susidarytų dvi poros, kartais teks žaisti su tuo pačiu porininku dar kartą.'],
    ['With an unchanged roster, 6 players in 9 rounds play 6 matches each with all 5 partners. For 8 players choose 7 rounds (7 matches, 7 partners), for 10 choose 15 (12 matches, 9 partners), and for 12 choose 11 (11 matches, 11 partners). Extra courts let matches run together.',
     'Jei dalyviai nesikeičia, 6 žaidėjai per 9 ratus sužaidžia po 6 rungtynes su visais 5 porininkais. 8 žaidėjams rinkitės 7 ratus (po 7 rungtynes ir 7 porininkus), 10 žaidėjų – 15 ratų (12 ir 9), o 12 žaidėjų – 11 ratų (11 ir 11). Keliose aikštelėse rungtynės gali vykti vienu metu.'],
    ['With 7 players, 14 rounds give each player 8 matches and all 6 partners. With 9 players, 9 rounds give each player all 8 partners exactly once. With 11 players, 17 rounds give each player 12 matches and all 10 partners. Round 17 has one match. Start now keeps these partnerships.',
     'Kai žaidžia 7 žaidėjai, per 14 ratų kiekvienas sužaidžia 8 rungtynes su visais 6 porininkais. Kai žaidžia 9, per 9 ratus kiekvienas po kartą žaidžia su visais 8 porininkais. Kai žaidžia 11, per 17 ratų kiekvienas sužaidžia 12 rungtynių su visais 10 porininkų. Paskutiniame rate žaidžiamos vienos rungtynės. Pasirinkus „Pradėti dabar“, suplanuotos poros išlieka.'],
    ['For the individual prize, use the standings after the planned rounds. ØP* shows your average match points per match. Three wins in four matches earn 6 points, so your average is 6 ÷ 4 = 1.50.',
     'Individualų prizą lemia lentelė po suplanuotų ratų. ØP* rodo, kiek turnyro taškų vidutiniškai pelnote per rungtynes. Jei laimėjote trejas rungtynes iš ketverių, pelnėte 6 taškus, tad jūsų vidurkis yra 6 ÷ 4 = 1,50.'],
    ['If players tie on ØP*, compare ØBH, the average of their opponents’ match-point averages. If you face the same opponent twice, their average counts twice. If ØBH is also tied, compare wins minus losses, then rally point difference. Players tied on all four share the place.',
     'Jei žaidėjų ØP* vienodas, lyginamas ØBH – jų sutiktų varžovų turnyro taškų per rungtynes vidurkių vidurkis. Jei prieš tą patį varžovą žaidėte du kartus, jo vidurkis įskaičiuojamas du kartus. Jei ir ØBH vienodas, lyginamas pergalių ir pralaimėjimų skirtumas, tada – pelnytų ir praleistų žaidimo taškų skirtumas. Sutapus visiems keturiems rodikliams, žaidėjai dalijasi vieta.'],
    ['An asterisk (*) beside your ØP* value means your average was adjusted for missed matches. The minimum match count is 75% of the average played by still-active original entrants, capped at 75% of their number. For an unqualified late arrival or an inactive player below the minimum, each missing match deducts the field’s average points per match before division by matches played. An active late arrival qualifies on reaching the minimum after playing.',
     'Žvaigždutė (*) prie jūsų ØP* reikšmės rodo, kad vidurkis pakoreguotas dėl praleistų rungtynių. Minimali rungtynių riba yra 75 % vis dar aktyvių pradinių dalyvių sužaistų rungtynių vidurkio, bet ne daugiau kaip 75 % šių dalyvių skaičiaus. Jei vėliau prisijungęs žaidėjas dar nepasiekė ribos arba neaktyvus žaidėjas jos nesiekia, už kiekvienas trūkstamas rungtynes iš taškų atimamas bendras taškų per rungtynes vidurkis. Tada dalijama iš sužaistų rungtynių skaičiaus. Vėliau prisijungęs aktyvus žaidėjas įvykdo reikalavimą sužaidęs ir pasiekęs ribą.']
  ],
  'Swiss System': [fixed, ['A win earns 2 match points. On equal points, BH₁ is the sum of your opponents’ match points. Opponents with 6, 4 and 2 points give you BH₁ = 12. If still tied, BH₂ adds up those opponents’ BH₁ scores. Teams level on all three share a place.',
    'Už pergalę skiriami 2 turnyro taškai. Jei taškų po lygiai, BH₁ yra sutiktų varžovų turnyro taškų suma. Jei varžovai turi 6, 4 ir 2 taškus, jūsų BH₁ = 12. Jei ir jis vienodas, BH₂ gaunamas sudėjus tų varžovų BH₁ rodiklius. Sutapus visiems trims rodikliams, komandos dalijasi vieta.'], bye],
  'Round Robin': [fixed, ['In one group of 6 teams, each plays 5 matches. Counting each meeting once gives 6 × 5 ÷ 2 = 15 matches. With several groups, calculate each group separately.',
    'Vienoje 6 komandų grupėje kiekviena komanda žaidžia po 5 rungtynes. Kiekvieną susitikimą skaičiuojant vieną kartą, iš viso bus 6 × 5 ÷ 2 = 15 rungtynių. Jei grupių kelios, kiekviena skaičiuojama atskirai.'],
    ['With 6 teams in one group and 3 rounds selected, each team plays 3 matches and the group plays 9 in total. A full cycle takes one fewer round than the number of teams in an even group, or as many rounds as teams in an odd group.',
    'Pasirinkus 3 ratus vienai 6 komandų grupei, kiekviena komanda žaidžia po 3 rungtynes, iš viso grupėje – 9. Jei komandų skaičius lyginis, visam ciklui reikia vienu ratu mažiau nei komandų. Jei nelyginis, ratų reikia tiek, kiek komandų.'],leagueRanking,bye],
  Whist: [['Enter individual players. Supported counts are multiples of four or one more from 4 to 97, plus 101. With 8 players the schedule has 7 rounds and 14 matches. With 9 players it has 9 rounds, and each player rests once. Scores can be entered in any order. Each player receives their pair’s result in the individual standings.',
    'Įrašykite žaidėjus po vieną. Nuo 4 iki 97 žaidėjų tinka keturių kartotiniai arba vienetu didesni skaičiai. Galima žaisti ir su 101 žaidėju. Su 8 žaidėjais sudaromi 7 ratai ir 14 rungtynių. Su 9 žaidėjais sudaromi 9 ratai, kiekvienas kartą ilsisi. Rezultatus galima įrašyti bet kuria tvarka. Poros rezultatas įskaitomas abiem žaidėjams individualioje lentelėje.'],leagueRanking],
  'Last One Standing': [['For example, with 3 lives a player can lose twice and still play. The third loss eliminates them. A rest preserves their lives. If three players survive rotating doubles, play ends and the standings decide the prize. If every ranking value matches, players share the place.',
    'Pavyzdžiui, su 3 gyvybėmis žaidėjas po dviejų pralaimėjimų dar gali žaisti. Trečią kartą pralaimėjęs jis iškrenta. Ilsintis gyvybės išlieka. Jei žaidžiant kintančiomis poromis lieka trys žaidėjai, turnyras baigiasi ir prizą lemia lentelė. Sutapus visiems rodikliams, vieta dalijamasi.']],
  Elimination: [fixed, ['Four teams play two semifinals and one final. Selecting third place adds a fourth match. With two courts the final and third-place match can run at the same time.', 'Keturios komandos žaidžia du pusfinalius ir finalą. Pasirinkus rungtynes dėl trečios vietos, iš viso žaidžiamos ketverios rungtynės. Dviejose aikštelėse finalas ir rungtynės dėl trečios vietos gali vykti vienu metu.'],bracketPlaces],
  'Double Elimination': [fixed, ['Four teams play six matches in total. A team that loses its opening match can still win the title by winning through the lower bracket and then winning the grand final. The grand final is played once.', 'Keturios komandos iš viso žaidžia šešerias rungtynes. Pirmąsias rungtynes pralaimėjusi komanda vis dar gali tapti čempione, jei įveikia apatinę lentelę ir laimi didįjį finalą. Didysis finalas žaidžiamas vieną kartą.']],
  'Direct Playoffs': [['Play one placement round after qualifying. The first two seeded teams meet for places 1 and 2, the next two for places 3 and 4, and so on. The winner takes the higher place. An unpaired last team keeps its place.', 'Po atrankos žaidžiamas vienas ratas dėl vietų. Pirmos dvi išskirstytos komandos žaidžia dėl 1 ir 2 vietų, kitos dvi – dėl 3 ir 4 vietų ir taip toliau. Laimėtoja užima aukštesnę vietą. Jei paskutinei komandai nėra varžovės, jos vieta nesikeičia.']],
  'Lord Have Mercy': [['This playoff follows individual qualifying. Choose how to form the opening doubles teams from the standings. Winners advance. When two winning pairs meet in a later round, each new pair takes one player from each advancing pair. The two players who win the final share first place.', 'Šios atkrintamosios žaidžiamos po individualios atrankos. Pasirinkite, kaip pagal lentelę sudaryti pradines poras. Laimėtojai patenka į kitą ratą. Susitikus dviem laimėjusioms poroms, naujos poros sudaromos paimant po vieną žaidėją iš kiekvienos poros. Abu finalą laimėję žaidėjai dalijasi pirmąja vieta.'],bracketPlaces]
};

const waitForRound = [
  'Save every score in the round, then tap Start now on a free court to begin the next round. A court that finishes early can play another match already scheduled in this round if all four players are free.',
  'Įrašykite visus rato rezultatus, tada prie laisvos aikštelės pasirinkite „Pradėti dabar“, kad pradėtumėte kitą ratą. Anksčiau atsilaisvinusioje aikštelėje galima žaisti kitas šio rato rungtynes, jei visi keturi žaidėjai laisvi.'
];
const openSchedule = [
  'All rounds are open from the start. When a court and all four players are free, you can play a scheduled match from a later round and save its score there.',
  'Visi ratai atverti nuo pradžios. Kai aikštelė ir visi keturi žaidėjai laisvi, galite žaisti vėlesnio rato rungtynes ir įrašyti rezultatą tame rate.'
];
export function courtTiming(format,lang){
  const rules={
    'King of the Court':['Qualifying rounds run until time expires, even if a pair reaches 21 points. At 0:00, record the last rally if it was in play, or tap Finish round. Tap Next round to see the new order. The final can also end early when a pair reaches the final target (default 15 points).','Atrankos ratas trunka iki laiko pabaigos, net jei pora surenka 21 tašką. Kai laikmatis rodo 0:00, įrašykite jau pradėto kamuolio rezultatą arba spauskite „Užbaigti ratą“. Paspaudę „Kitas ratas“ pamatysite naują porų eilę. Finalas gali baigtis anksčiau, kai pora pasiekia nustatytą taškų ribą (pagal numatytąją nuostatą – 15).'],
    Whist:openSchedule,
    'Monster-DYP':['All rounds are drawn in advance. Start now keeps the planned partners and opponents. When several matches are possible, the app tries to avoid a fourth game in a row and gives priority to players who have waited longer.',
      'Visų ratų poros ir varžovai nustatomi iš anksto. Pasirinkus „Pradėti dabar“, porininkai ir varžovai nesikeičia. Jei galima rinktis iš kelių rungtynių, programėlė stengiasi išvengti ketvirtų rungtynių iš eilės ir pirmenybę teikia ilgiau laukusiems žaidėjams.'],
    'Round Robin':['With “Play every team”, a later match can start as soon as its four players and a court are free. With “Choose number of rounds”, save every score in the current round before opening the next.',
      'Pasirinkus „Žaisti su visomis komandomis“, vėlesnes rungtynes galima pradėti, kai laisvi visi keturi žaidėjai ir aikštelė. Pasirinkus ratų skaičių, kitą ratą galima atverti įrašius visus dabartinio rato rezultatus.'],
    'Last One Standing':['Save every score in the round. After the last score, the app checks who still has lives and opens the next round automatically if enough players remain.',
      'Įrašykite visus rato rezultatus. Įrašius paskutinį, programėlė patikrina likusias gyvybes ir automatiškai pradeda kitą ratą, jei dar pakanka žaidėjų.'],
    'Direct Playoffs':['There is one placement round. Each match can start when its court and players are free.',
      'Žaidžiamas vienas ratas dėl vietų. Rungtynės gali prasidėti, kai laisvi žaidėjai ir aikštelė.']
  };
  return (rules[format]||waitForRound)[lang==='lt'?1:0];
}

export const manualFormats=Object.keys(calculations);
export function formatInstructions(format,lang) {
  return [...(modes[format]?.[lang] || []), courtTiming(format,lang), ...calculations[format].map(text=>text[lang==='lt'?1:0])];
}
