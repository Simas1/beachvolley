// Display names and English descriptions follow the supplied Tournament Modes cards.
export const modes = {
  'Swiss System': {
    icon: 'swiss',
    en: ['In a Swiss System tournament, the calculation of rounds will be based on the strengths of the participants. In principle, every team is up against every other team, but the opponents are drawn in a way, that the teams preferably play against teams next to them in the table. This leads to a meaningful table after a few rounds.',
      'Perfect for big tournaments where without enough time for a Round Robin.'],
    lt: ['Šveicariškoje sistemoje varžovai parenkami pagal dalyvių rezultatus. Komandos dažniausiai žaidžia su artimiausiais kaimynais turnyro lentelėje. Taip jau po kelių ratų išryškėja dalyvių pajėgumas.',
      'Tinka dideliems turnyrams, kai neužtenka laiko visiems sužaisti tarpusavyje.']
  },
  'Monster-DYP': {
    icon: 'monster',
    en: ['This mode is a single-player mode. Each player gets a randomly assigned partner and plays against another random team. The attempt ist, that every player is playing once with each other in fair balanced matches. With every won game, the winning team gets points and it’s all about fighting for the top position in the table. It is possible to add and remove player at any time.',
      'An elimination round with fixed teams can be started at any time.'],
    lt: ['Kiekvienas žaidėjas varžosi dėl individualios vietos. Burtai parenka porininką ir varžovų porą. Siekiama, kad kiekvienas sužaistų su kuo daugiau skirtingų porininkų ir rungtynės būtų apylygės. Už pergalę abu porininkai gauna taškų. Dalyviai gali prisijungti arba pasitraukti vykstant turnyrui.',
      'Po atrankos galima rengti atkrintamąsias varžybas pastoviomis poromis.']
  },
  'Round Robin': {
    icon: 'robin',
    en: ['The classic mode for almost every sport. The teams are divided into groups and each team plays against each other of the same group. If all teams are assigned to the same group, every team is playing against each other. If you aren’t yet exhausted, you can start another round.',
      'An elimination round, which is set according to the placement in the group, can be started at any time.'],
    lt: ['Klasikinė ratų sistema. Komandos suskirstomos į grupes ir žaidžia su kiekviena savo grupės komanda. Jei grupė viena, visos komandos susitinka tarpusavyje. Jei dar turite jėgų, galite žaisti dar kartą.',
      'Pagal vietas grupėse galima sudaryti atkrintamųjų varžybų poras.']
  },
  'Last One Standing': {
    icon: 'standing',
    en: ['As with MonsterDYP, every player is playing for themselves. However, it is not played for points, but for survival. Before the tournament starts, each player gets a fixed amount of lives that must be defended. Each round a new teammate is computed and you compete with another random team. The loser loses a life.',
      'Once a player has no lives left, he is out of the tournament. At the end, the last three players are playing one-on-one until only the winner is alive.'],
    lt: ['Kaip ir „Monster-DYP“, kiekvienas žaidėjas varžosi individualiai. Tikslas – išlikti turnyre. Pradžioje visi gauna nustatytą gyvybių skaičių. Kas ratą parenkami nauji porininkai ir varžovai. Pralaimėję žaidėjai netenka po vieną gyvybę.',
      'Praradęs visas gyvybes žaidėjas iškrenta. Paskutiniai trys žaidžia vienas prieš vieną, kol lieka laimėtojas.']
  },
  Rounds: {
    icon: 'rounds', name: 'Single Rounds',
    en: ['The round system is a shorter version of round robin. Each team is playing every round against another team from the same group. Unlike „Round Robin“, you can play as many rounds as you like. When all players have played against everyone from the same group, it starts over.',
      'An elimination round, which is set according to the placement in the group, can be started at any time.'],
    lt: ['Tai trumpesnis ratų sistemos variantas. Kiekviename rate komanda žaidžia su kita savo grupės komanda. Ratų skaičių pasirenkate patys. Kai visi grupės dalyviai sužaidžia tarpusavyje, ciklas prasideda iš naujo.',
      'Pagal vietas grupėse galima sudaryti atkrintamųjų varžybų poras.']
  },
  Whist: {
    icon: 'whist',
    en: ['In this tournament, every player exactly competes one time with each other player and exactly two times against each of the others. So this is the only single player mode that creates a fully balanced schedule. Unfortunately, this mode can only be played with 4n and 4n+1 players. For example: 4,5, 8,9, 12,13, ...,100, 101.',
      'Perfect for smaller groups of the right size, that would like to make sure that everyone gets the same chance.'],
    lt: ['Kiekvienas dalyvis su kiekvienu kitu žaidėju vieną kartą žaidžia poroje ir du kartus – priešingose pusėse. Taip visi gauna vienodą tvarkaraštį. Žaidėjų skaičius turi dalytis iš keturių arba būti vienetu didesnis: 4, 5, 8, 9, 12, 13 ir t. t.',
      'Tinka mažesnėms tinkamo dydžio grupėms, norinčioms visiems užtikrinti vienodas galimybes.']
  },
  Elimination: {
    icon: 'elimination',
    en: ['Probably everyone has seen a elimination tournament once in his lifetime. In every round, the losers of each match will be out of the tournament. The winners will play on in the next round until the grand finale of the two best participants. It is possible to play out the third and fourth place as well.'],
    lt: ['Kiekvieno rato pralaimėtojai iškrenta, o laimėtojai patenka į kitą ratą. Galiausiai finale susitinka du stipriausi dalyviai. Galima surengti ir rungtynes dėl trečios vietos.']
  },
  'Double Elimination': {
    icon: 'double',
    en: ['The basic idea of the double elimination is the same as the normal elimination. The difference is that the participants get a second chance after loosing a match. Therefor a looser tree exist where all unlucky participants plays on. The one who wins here, will end up und the grand finale and has the chance to win the tournament.'],
    lt: ['Po pirmojo pralaimėjimo dalyvis gauna antrą galimybę ir pereina į pralaimėjusiųjų lentelę. Šios lentelės laimėtojas patenka į didįjį finalą ir gali tapti turnyro čempionu.']
  }
};
