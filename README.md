# BeachVolley

An offline, mobile-first volleyball tournament manager. The format catalogue follows the [KickerTool manual](https://tournament.app/manual/kickertool/modes/). The draws and tables run locally, with no accounts, server or runtime dependencies.

## Formats

| Starting format | Draw and ranking |
| --- | --- |
| Monster-DYP | Random doubles. Later draws prioritize rest distribution and fresh partnerships, followed by opponent variety and team balance. Rank by adjusted average match points, opponent average, set difference and rally difference. Late arrivals can fill a match with resting players. Pause, resume or withdraw players from future draws. |
| Swiss System | Monrad or Dutch pairings, no rematches, optional scored byes. Standings use match points and two levels of Buchholz. The stage closes when no legal complete round remains. |
| Round Robin | Full circle schedule from the start, optionally split into groups. Scores may be entered in any round. |
| Rounds | Draw a round of the circle schedule at a time, up to a complete cycle in each group. |
| Whist | Every pair plays together exactly once and on opposing sides twice. Supported fields are 4n and 4n+1 up to 97, plus 101. The fixed schedules use mathematical starters from [Bill Butler](https://www.durangobill.com/BridgeCyclicSolutions.html), including the nine-player design attributed there to J. D. A. Wiseman. |
| Last One Standing | Each loss costs a life. Choose rotating players or fixed teams. Rotating doubles ends when fewer than four players have lives left; the standings decide the result. Fixed doubles continues until one team survives. |
| Elimination | Seeded single-elimination bracket with first-round byes and an optional third-place match. |
| Double Elimination | Upper and lower brackets meet in one grand final. |

After qualification, start a seeded elimination bracket, double elimination, or **Direct Playoffs** (adjacent places). **Lord Have Mercy** forms doubles from an even individual field and splits winning partners before their next match. Queued rounds use the configured courts in waves. Duration estimates count parallel matches once per wave and exclude breaks.

BeachVolley uses one volleyball set per match with a two-point winning margin. A match win earns two ranking points. Draw searches implement the published priorities independently. KickerTool's exact internal weights and random draws have not been independently verified. Foosball-specific match options and overlapping-round pre-draw are outside this implementation.

## Session and installation

Open [BeachVolley](https://simas1.github.io/beachvolley/). In Safari use **Share → Add to Home Screen**. In Android use the browser's install action. Load the installed app online until **Available offline** appears. The service worker caches application files. Rosters and scores use session storage; **End session** clears them. Export a text snapshot to share a static copy.

## Run or publish

Run `node --test` with Node 22 or later. Run `python3 -m http.server 8000 --directory docs` for a local preview. GitHub Actions publishes the app to Pages on changes to the app or its publishing files on main. The footer and offline cache use the same release number, calculated from the number of commits affecting those files. Local source previews show v-dev. To preview a release build, run `node scripts/build-pages.mjs` and serve the dist folder.
