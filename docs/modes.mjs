// Mode descriptions are localized for the tournament rules supported by BeachVolley.
const fixedParticipation = {en: "The roster is fixed once play starts. Players cannot join late, pause, or withdraw through the app.", lt: "Pradėjus žaisti dalyvių sąrašas fiksuojamas. Programėlėje negalima vėliau prisijungti, pristabdyti dalyvavimo ar pasitraukti."};

export const formatGroups = [
  {en:'Rotating partners', lt:'Kintančios poros', formats:['Monster-DYP','Whist']},
  {en:'Fixed-team league', lt:'Pastovių porų lyga', formats:['Round Robin','Swiss System']},
  {en:'Knockout & survival', lt:'Atkrintamosios ir išlikimas', formats:['Elimination','Double Elimination','Last One Standing','King of the Court']}
];

export const modes = {
  'King of the Court': {
    icon:'crown', name:{en:'King of the Court',lt:'Aikštelės karalius'},
    summary:{en:'Two to five fixed pairs share one court. Challengers always serve. Only the pair on the king’s side can score.',lt:'Vienoje aikštelėje žaidžia 2–5 pastovios poros. Visada paduoda varžovų pora. Taškus pelnyti gali tik karalių pusėje žaidžianti pora.'},
    details:{en:'If the king’s pair wins the rally, they earn 1 point and stay. If the challengers win, they earn 0 points and move to the king’s side to receive the next serve. After each rally, the losing pair goes to the back of the queue and the first pair in line serves.',lt:'Jei kamuolį laimi karalių pora, ji pelno 1 tašką ir lieka savo pusėje. Jei laimi varžovai, jie gauna 0 taškų ir pereina į karalių pusę priimti kito padavimo. Kamuolį pralaimėjusi pora stoja į eilės galą, o paduoda pirma eilėje esanti pora.'},
    participation:fixedParticipation
  },
  'Swiss System': {
    icon: 'swiss', name: {en:'Swiss System', lt:'Šveicariškoji sistema'},
    summary: {en: "Each round, face a new team with a similar tournament record when possible.", lt: "Kiekvieną ratą susitikite su nauja komanda, jei įmanoma, pasiekusia panašių rezultatų."},
    details: {en: "A win earns 2 match points. After each round the draw looks for teams on similar points that have yet to meet. If a full round of new opponents is impossible, the stage ends. When teams finish level on points, their opponents’ results help break the tie.", lt: "Už pergalę skiriami 2 turnyro taškai. Po kiekvieno rato ieškoma panašiai taškų surinkusių ir dar tarpusavyje nežaidusių komandų. Jei visam ratui naujų varžovų parinkti nepavyksta, etapas baigiasi. Surinkus po lygiai taškų, vietą padeda nustatyti sutiktų varžovų rezultatai."},
    participation: {en: "A complete pair can join while at least one first-round score is still missing. After that the roster closes. The app has no pause or withdrawal option for Swiss teams.", lt: "Visa dviejų žaidėjų komanda gali prisijungti, kol trūksta bent vieno pirmojo rato rezultato. Vėliau sąrašas uždaromas. Šiame formate programėlėje negalima pristabdyti komandos dalyvavimo ar jos išbraukti."},
    en: ["Play a planned number of rounds. After the opening draw, players or teams face opponents with similar match points. Monrad favours neighbours in the standings. Dutch pairings aim to match the top half of each points group against its bottom half.",
      "Each opponent can be faced only once. The stage can finish early if a full round of new pairings is impossible. Match points decide the standings, with opponent strength breaking ties."],
    lt: ["Pasirinkite ratų skaičių. Po pirmojo rato žaidėjams ar komandoms parenkami panašiai taškų surinkę varžovai. Pagal Monrado sistemą pirmenybė teikiama lentelės kaimynams. Pagal olandiškąją sistemą vienodai taškų surinkusių dalyvių grupės viršutinė pusė poruojama su apatine, kai tai įmanoma.",
      "Su tuo pačiu varžovu žaidžiama tik kartą. Jei visam ratui nebepavyksta sudaryti naujų porų, etapas baigiasi anksčiau. Vietą lemia surinkti taškai, o jiems sutapus – varžovų rezultatai."]
  },
  'Monster-DYP': {
    icon: 'monster', name: {en:'Partner Shuffle', lt:'Porų burtai'},
    summary: {en: "Enter individually. Partners change and each player earns their own ranking.", lt: "Registruokitės po vieną. Porininkai keičiasi, o kiekvienas žaidėjas varžosi dėl savo vietos lentelėje."},
    details: {en: "The draw spreads rest rounds around and looks for fresh partners and opponents. Each partner earns 2 match points for a win. Three wins in four matches give you 6 ÷ 4 = 1.50 points per match. A late arrival or an inactive player who has played too few matches may have a lower adjusted average.", lt: "Sudarant ratą paskirstomas poilsis ir ieškoma naujų porininkų bei varžovų. Už pergalę abu porininkai gauna po 2 turnyro taškus. Trys pergalės per ketverias rungtynes duoda 6 ÷ 4 = 1,50 taško per rungtynes. Vėliau prisijungusio ar neaktyvaus žaidėjo vidurkis gali būti sumažintas, jei jis sužaidė per mažai rungtynių."},
    participation: {en: "Players can join late, pause and return, or withdraw permanently. Pauses and withdrawals apply to future draws. A late arrival can play in the current round if four waiting players can form a match.", lt: "Galima prisijungti vėliau, padaryti pertrauką ir grįžti arba visam laikui pasitraukti. Pertraukos ir pasitraukimai taikomi būsimiems burtams. Naujokas gali žaisti jau šiame rate, jei iš keturių laukiančių žaidėjų galima sudaryti rungtynes."},
    en: ["Enter as individuals and play doubles. Each draw spreads rests across the field and looks for fresh partners and opponents. Players can join late, pause or withdraw during the tournament.",
      "Both partners earn 2 match points for a win. Players are ranked by their adjusted average match points per game, with opponents’ average points as the first tiebreaker."],
    lt: ["Registruokitės po vieną ir žaiskite poromis. Sudarant ratą stengiamasi tolygiai paskirstyti poilsį ir kiekvienam parinkti vis kitus porininkus bei varžovus. Žaidėjai gali prisijungti vėliau, padaryti pertrauką ar pasitraukti.",
      "Už pergalę abu porininkai gauna po 2 turnyro taškus. Vietą lemia pakoreguotas per rungtynes pelnytų turnyro taškų vidurkis. Jei jis vienodas, pirmiausia lyginami varžovų taškų vidurkiai."]
  },
  'Round Robin': {
    icon: 'robin', name: {en:'Round Robin', lt:'Ratų sistema'},
    summary: {en: "Keep your partner. Play every other team in your group, or choose how many rounds fit your time.", lt: "Žaiskite su tuo pačiu porininku. Susitikite su visomis grupės komandomis arba pasirinkite, kiek ratų spėsite sužaisti."},
    details: {en: "Play every team shows the full group schedule immediately. Choose number of rounds opens one round at a time. A group of 6 teams can play all 5 rounds or choose just 3. Each win earns the team 2 match points.", lt: "Pasirinkus „Žaisti su visomis komandomis“, iškart matomas visas grupės tvarkaraštis. Pasirinkus ratų skaičių, atveriama po vieną ratą. Šešių komandų grupė gali žaisti visus 5 ratus arba pasirinkti, pavyzdžiui, 3. Už pergalę komanda gauna 2 turnyro taškus."},
    participation: fixedParticipation,
    en: ['Play every team schedules all matches in your group from the start. Enter results in any order.',
      'Choose number of rounds uses the same fixed pairs and opponents. Pick up to one full cycle and open one round at a time. In a group with an odd number of teams, one team rests each round.'],
    lt: ['Pasirinkus „Žaisti su visomis komandomis“, visos grupės rungtynės suplanuojamos iš anksto. Rezultatus galima įrašyti bet kuria tvarka.',
      'Pasirinkus „Pasirinkti ratų skaičių“, poros ir varžovų eilė lieka tie patys. Galima žaisti iki vieno viso ciklo, atveriant po vieną ratą. Jei grupėje komandų skaičius nelyginis, kiekvieną ratą viena ilsisi.']
  },
  'Last One Standing': {
    icon: 'standing', name: {en:'Last One Standing', lt:'Išlikimas'},
    summary: {en: "Partners rotate by default. Choose fixed teams to stay with the same partner. Each loss costs one life.", lt: "Pagal numatytąją tvarką porininkai keičiasi. Jei norite žaisti su tuo pačiu porininku, pasirinkite pastovias komandas. Pralaimėjus prarandama viena gyvybė."},
    details: {en: "With rotating partners, both players on the losing side lose one life each. Play ends when fewer than four players have lives left. Remaining lives decide first place, with the last round played as the first tiebreaker. With fixed teams, the last pair with a life wins.", lt: "Žaidžiant kintančiomis poromis, abu pralaimėjusios poros žaidėjai praranda po gyvybę. Kai gyvybių turi mažiau nei keturi žaidėjai, turnyras baigiasi. Pirmą vietą lemia likusios gyvybės, o jei jų po lygiai – paskutinis žaistas ratas. Žaidžiant pastoviomis poromis laimi paskutinė gyvybių turinti komanda."},
    participation: fixedParticipation,
    en: ["Choose how many lives each player or fixed team starts with. Each loss costs one life. In rotating doubles, both losing players lose a life each. Anyone who runs out of lives is eliminated.",
      "Once all scores for a round are in, the next round starts automatically. Rotating doubles ends when fewer than four players have lives left. Remaining lives decide first place, followed by last round played, set difference and point difference. In fixed doubles, the last team with a life wins."],
    lt: ["Pasirinkite, kiek gyvybių turės kiekvienas žaidėjas ar pastovi komanda. Pralaimėjus prarandama viena gyvybė. Žaidžiant kintančiomis poromis, abu pralaimėjusios poros žaidėjai praranda po gyvybę. Praradęs visas gyvybes dalyvis iškrenta.",
      "Įrašius visus rato rezultatus, kitas ratas prasideda automatiškai. Kintančių porų turnyras baigiasi, kai gyvybių lieka mažiau nei keturiems žaidėjams. Vietas lemia likusios gyvybės, paskutinis žaistas ratas, setų ir taškų skirtumai. Žaidžiant pastoviomis poromis laimi paskutinė gyvybių turinti komanda."]
  },
  Whist: {
    icon: 'whist', name: {en:'Full Partner Rotation', lt:'Visa porininkų rotacija'},
    summary: {en: "Over the full schedule, partner with everyone once and face everyone twice.", lt: "Per visą turnyrą su kiekvienu žaidėju kartą žaisite poroje ir du kartus susitiksite kaip varžovai."},
    details: {en: "The full schedule is ready before the first serve. With 8 players, everyone plays 7 matches. Each partner earns 2 match points for a win, and the final standings rank players individually.", lt: "Visas tvarkaraštis sudaromas prieš pirmą padavimą. Kai žaidėjų yra 8, kiekvienas sužaidžia 7 rungtynes. Už pergalę abu porininkai gauna po 2 turnyro taškus, o galutinėje lentelėje vertinamas kiekvienas žaidėjas."},
    participation: fixedParticipation,
    en: ['Over the full schedule, you play alongside every other player once and against each of them twice.',
      'The full schedule is ready before the first serve. Each player earns an individual ranking from their pair’s results.'],
    lt: ['Per visą turnyrą su kiekvienu kitu žaidėju vieną kartą žaisite poroje, o du kartus – vienas prieš kitą.',
      'Visas tvarkaraštis sudaromas dar prieš pirmą padavimą. Pagal poros rezultatus kiekvienam žaidėjui skaičiuojama individuali vieta lentelėje.']
  },
  Elimination: {
    icon: 'elimination', name: {en:'Elimination', lt:'Vieno minuso sistema'},
    summary: {en: "Play in fixed pairs. One loss ends your chance at the title.", lt: "Žaiskite pastoviomis poromis. Pralaimėjusios poros kelias į čempionų titulą baigiasi."},
    details: {en: "Winning pairs stay together and advance until two pairs meet in the final. The winner takes first place. Select Play for third place to give the two losing semifinalists a medal match of their own.", lt: "Laimėjusios poros lieka kartu ir keliauja į kitą ratą, kol dvi poros susitinka finale. Finalo laimėtojai užima pirmą vietą. Pasirinkus „Žaisti dėl trečios vietos“, pusfinaliuose pralaimėjusios poros susitinka dėl bronzos."},
    participation: fixedParticipation,
    en: ["Winners advance through a seeded bracket. One loss ends a player’s or team’s chance at the title. If the bracket has empty slots, the highest seeds advance past the first round automatically.",
      "The final decides the champion. You can also enable a third-place match between the two losing semifinalists."],
    lt: ["Dalyviai suskirstomi į atkrintamųjų poras pagal skirstymo numerius. Laimėtojai patenka į kitą ratą, o pralaimėję nebegali tapti čempionais. Jei lentelėje yra laisvų vietų, aukščiausiai išskirstyti dalyviai pirmąjį ratą įveikia be kovos.",
      "Čempionas paaiškėja finale. Taip pat galite pasirinkti rungtynes dėl trečios vietos tarp pusfinaliuose pralaimėjusių dalyvių."]
  },
  'Double Elimination': {
    icon: 'double', name: {en:'Double Elimination', lt:'Dviejų minusų sistema'},
    summary: {en: "Play in fixed pairs. A loss in the upper bracket sends your pair to the lower bracket, where another loss eliminates you. One grand final decides the title.", lt: "Žaiskite pastoviomis poromis. Pralaimėjusi viršutinėje lentelėje, pora pereina į apatinę. Ten pralaimėjusi ji iškrenta. Čempionus lemia vienos finalinės rungtynės."},
    details: {en: "After losing in the upper bracket, your pair can still reach the final through the lower bracket. A loss in the lower bracket eliminates your pair. The grand final decides the title even if its loser was previously unbeaten.", lt: "Pralaimėjusi viršutinėje lentelėje, pora vis dar gali pasiekti finalą per apatinę lentelę. Pralaimėjus apatinėje lentelėje, pora iškrenta. Čempionus lemia vienos finalinės rungtynės, net jei jas pralaimėjusi pora iki tol žaidė be pralaimėjimų."},
    participation: fixedParticipation,
    en: ["Everyone starts in the upper bracket. A loss there sends you to the lower bracket, where you can still reach the final. A loss in the lower bracket eliminates you.",
      "The upper- and lower-bracket winners meet in one grand final. That match decides the champion even if it is the upper-bracket winner’s first loss."],
    lt: ["Visi pradeda viršutinėje turnyro lentelėje. Joje pralaimėję patenka į apatinę lentelę ir dar gali pasiekti finalą. Pralaimėjus apatinėje lentelėje iš turnyro iškrentama.",
      "Viršutinės ir apatinės lentelių laimėtojai susitinka viename didžiajame finale. Jo laimėtojas tampa čempionu net ir tada, kai varžovas pralaimi pirmą kartą."]
  }
};
