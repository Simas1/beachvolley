# BeachVolley

An offline, mobile-first volleyball tournament manager. The format catalogue follows the [KickerTool manual](https://tournament.app/manual/kickertool/modes/). The draws and tables run locally, with no accounts, server or runtime dependencies.

## Formats

| Starting format | Draw and ranking |
| --- | --- |
| Partner Shuffle (Monster-DYP) | Rotating doubles with rounds drawn in advance. A free court can start the earliest scheduled match with four available players, keeping its partners and opponents. Rank by adjusted average match points, opponent average, set difference and rally difference. Late arrivals can fill a match with resting players. Pause, resume or withdraw players from future draws. |
| Swiss System | Monrad or Dutch pairings, no rematches, optional scored byes. Standings use match points and two levels of Buchholz. The stage closes when no legal complete round remains. |
| Round Robin | Play every team for a full group schedule with scores in any order, or choose the number of rounds and play one round at a time. |
| Full Partner Rotation (Whist) | Every pair plays together exactly once and on opposing sides twice. Supported fields are 4n and 4n+1 up to 97, plus 101. The fixed schedules use mathematical starters from [Bill Butler](https://www.durangobill.com/BridgeCyclicSolutions.html), including the nine-player design attributed there to J. D. A. Wiseman. |
| Last One Standing | Each loss costs a life. Choose rotating players or fixed teams. Rotating doubles ends when fewer than four players have lives left; the standings decide the result. Fixed doubles continues until one team survives. |
| Elimination | Seeded single-elimination bracket with first-round byes and an optional third-place match. |
| Double Elimination | Upper and lower brackets meet in one grand final. |

After qualification, start a seeded elimination bracket, double elimination, or **Direct Playoffs** (adjacent places). **Lord Have Mercy** forms doubles from an even individual field and splits winning partners before their next match. Within a round, matches scheduled at the same time form a group. Group numbers appear when a round needs multiple groups. Duration estimates count simultaneous matches once per group and exclude breaks.

BeachVolley uses one volleyball set per match with a two-point winning margin. A match win earns two ranking points. Draw searches implement the published priorities independently. KickerTool's exact internal weights and random draws have not been independently verified. Foosball-specific match options and overlapping-round pre-draw are outside this implementation.

## Session and installation

Open [BeachVolley](https://simas1.github.io/beachvolley/). In Safari use **Share → Add to Home Screen**. In Android use the browser's install action. Load the installed app online until **Available offline** appears. The service worker caches application files. Ending a session clears matches and scores. Select **Save the player list on this device for next time** to prefill the next tournament, even after closing the app. Clear the checkbox when ending a session to forget the saved list. Export a text snapshot to share a static copy.

## Tournament tests

Run `node --test` with Node 22 or later. GitHub runs the **Tournament rules** check on pushes and pull requests. The Pages build also runs the tournament engine tests before publishing.

The required check also runs browser tests for playoff availability. To run them locally with Google Chrome and Python 3 installed, run `npm ci` and `npm run test:browser`. They play matches through the interface and compare the available playoff formats with the English and Lithuanian manual entries.

The matrix exercises 4–24 players with 1–6 courts across all seven formats, including both Round Robin schedules and both Last One Standing variants. It plays supported setups to completion, checks unsupported rosters, and exercises excess court capacity. The tests check doubles pairings, court conflicts, standings, survival and playoff outcomes. Partner Shuffle tests let the lowest-numbered available court finish first to exercise uneven court speeds. Draws use repeatable seeds so a failing setup can be reproduced.

## Run or publish

Run `python3 -m http.server 8000 --directory docs` for a local preview. GitHub Actions publishes the app to Pages on changes to the app or its publishing files on main. The footer and offline cache use the same release number, calculated from the number of commits affecting those files. Local source previews show v-dev. To preview a release build, run `node scripts/build-pages.mjs` and serve the dist folder.
