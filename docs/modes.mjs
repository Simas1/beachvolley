// Mode descriptions are localized for the tournament rules supported by BeachVolley.
export const modes = {
  'Swiss System': {
    icon: 'swiss',
    en: ["Play a planned number of rounds. After the opening draw, players or teams face opponents with similar match points. Monrad favours neighbours in the standings. Dutch pairings aim to match the top half of each points group against its bottom half.",
      "Each opponent can be faced only once. The stage can finish early if a full round of new pairings is impossible. Match points decide the standings, with opponent strength breaking ties."],
    lt: ["Pasirinkite ratų skaičių. Po pirmojo rato žaidėjams ar komandoms parenkami panašiai taškų surinkę varžovai. Pagal Monrado sistemą pirmenybė teikiama lentelės kaimynams. Pagal olandiškąją sistemą vienodai taškų surinkusių dalyvių grupės viršutinė pusė poruojama su apatine, kai tai įmanoma.",
      "Su tuo pačiu varžovu žaidžiama tik kartą. Jei visam ratui nebepavyksta sudaryti naujų porų, etapas baigiasi anksčiau. Vietą lemia surinkti taškai, o jiems sutapus – varžovų rezultatai."]
  },
  'Monster-DYP': {
    icon: 'monster',
    en: ["Enter as individuals and play doubles. Each draw spreads rests across the field and looks for fresh partners and opponents. Players can join late, pause or withdraw during the tournament.",
      "Both partners earn 2 match points for a win. Players are ranked by their adjusted average match points per game, with opponents’ average points as the first tiebreaker. You can start playoffs once all matches drawn so far have results."],
    lt: ["Registruokitės po vieną ir žaiskite poromis. Sudarant ratą stengiamasi tolygiai paskirstyti poilsį ir kiekvienam parinkti vis kitus porininkus bei varžovus. Žaidėjai gali prisijungti vėliau, padaryti pertrauką ar pasitraukti.",
      "Už pergalę abu porininkai gauna po 2 turnyro taškus. Vietą lemia pakoreguotas per rungtynes pelnytų turnyro taškų vidurkis. Jei jis vienodas, pirmiausia lyginami varžovų taškų vidurkiai. Įrašę visų iki tol paskirtų rungtynių rezultatus, galite pradėti atkrintamąsias."]
  },
  'Round Robin': {
    icon: 'robin',
    en: ['Play every team schedules all matches in your group from the start. Enter results in any order.',
      'Choose number of rounds uses the same fixed pairs and opponents. Pick up to one full cycle and open one round at a time. In a group with an odd number of teams, one team rests each round.'],
    lt: ['Pasirinkus „Žaisti su visomis komandomis“, visos grupės rungtynės suplanuojamos iš anksto. Rezultatus galima įrašyti bet kuria tvarka.',
      'Pasirinkus „Pasirinkti ratų skaičių“, poros ir varžovų eilė lieka tie patys. Galima žaisti iki vieno viso ciklo, atveriant po vieną ratą. Jei grupėje komandų skaičius nelyginis, kiekvieną ratą viena ilsisi.']
  },
  'Last One Standing': {
    icon: 'standing',
    en: ["Choose how many lives each player or fixed team starts with. Each loss costs one life. In rotating doubles, both losing players lose a life each. Anyone who runs out of lives is eliminated.",
      "Once all scores for a round are in, the next round starts automatically. Rotating doubles ends when fewer than four players have lives left. Remaining lives decide first place, followed by last round played, set difference and point difference. In fixed doubles, the last team with a life wins."],
    lt: ["Pasirinkite, kiek gyvybių turės kiekvienas žaidėjas ar pastovi komanda. Pralaimėjus prarandama viena gyvybė. Žaidžiant kintančiomis poromis, abu pralaimėjusios poros žaidėjai praranda po gyvybę. Praradęs visas gyvybes dalyvis iškrenta.",
      "Įrašius visus rato rezultatus, kitas ratas prasideda automatiškai. Kintančių porų turnyras baigiasi, kai gyvybių lieka mažiau nei keturiems žaidėjams. Vietas lemia likusios gyvybės, paskutinis žaistas ratas, setų ir taškų skirtumai. Žaidžiant pastoviomis poromis laimi paskutinė gyvybių turinti komanda."]
  },
  Whist: {
    icon: 'whist',
    en: ['Over the full schedule, you play alongside every other player once and against each of them twice.',
      'From 4 to 97 players, the roster size must be a multiple of four or one more: 4, 5, 8, 9, …, 96, 97. The only larger size supported is 101.'],
    lt: ['Per visą turnyrą su kiekvienu kitu žaidėju vieną kartą žaisite poroje, o du kartus – vienas prieš kitą.',
      'Kai dalyvių yra nuo 4 iki 97, jų skaičius turi būti keturių kartotinis arba vienetu didesnis: 4, 5, 8, 9, …, 96, 97. Iš didesnių grupių tinka tik 101 žaidėjo grupė.']
  },
  Elimination: {
    icon: 'elimination',
    en: ["Winners advance through a seeded bracket. One loss ends a player’s or team’s chance at the title. If the bracket has empty slots, the highest seeds advance past the first round automatically.",
      "The final decides the champion. You can also enable a third-place match between the two losing semifinalists."],
    lt: ["Dalyviai suskirstomi į atkrintamųjų poras pagal skirstymo numerius. Laimėtojai patenka į kitą ratą, o pralaimėję nebegali tapti čempionais. Jei lentelėje yra laisvų vietų, aukščiausiai išskirstyti dalyviai pirmąjį ratą įveikia be kovos.",
      "Čempionas paaiškėja finale. Taip pat galite pasirinkti rungtynes dėl trečios vietos tarp pusfinaliuose pralaimėjusių dalyvių."]
  },
  'Double Elimination': {
    icon: 'double',
    en: ["Everyone starts in the upper bracket. A loss there sends you to the lower bracket, where you can still reach the final. A loss in the lower bracket eliminates you.",
      "The upper- and lower-bracket winners meet in one grand final. That match decides the champion even if it is the upper-bracket winner’s first loss."],
    lt: ["Visi pradeda viršutinėje turnyro lentelėje. Joje pralaimėję patenka į apatinę lentelę ir dar gali pasiekti finalą. Pralaimėjus apatinėje lentelėje iš turnyro iškrentama.",
      "Viršutinės ir apatinės lentelių laimėtojai susitinka viename didžiajame finale. Jo laimėtojas tampa čempionu net ir tada, kai varžovas pralaimi pirmą kartą."]
  }
};
