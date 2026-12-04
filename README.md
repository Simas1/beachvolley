# <img src="docs/icon-192.png" width="38" alt=""> BeachVolley

Run a beach volleyball tournament from your phone. Enter the players, assign courts, keep score courtside and see who takes first place. BeachVolley runs on your device in English or Lithuanian and works offline after the first load.

**[Open BeachVolley](https://simas1.github.io/beachvolley/)** · [Organizer’s guide](guide/README.md) · [Choose a format](#choose-a-format)

![Two matches in progress in Sunday doubles, with a separate scoreboard for each court.](guide/images/matches.png)

## Your first tournament

1. **Pick a format.** Try **Partner Shuffle** for an individual prize or **Round Robin** if players already have partners.
2. **Enter one player per line.** For fixed teams, lines 1 and 2 form a pair, then lines 3 and 4. Choose the available courts and check the green summary. With six players, one court starts and two players rest.
3. **Tap Start tournament.** In **Matches**, use **+** and **−** on the court where the rally happened. At a winning score of 21, a 21–19 set is complete. At 21–20, keep playing until one side leads by two. Tap **Save score** to record the result.
4. **Follow the finish.** **Progress** shows matches played and estimated time remaining. **Standings** shows the ranking and explains what decided first place. Use **Export snapshot** to keep a copy before ending the session.

## Choose a format

<table>
  <thead>
    <tr><th colspan="2">Format</th><th>How you play</th></tr>
  </thead>
  <tbody>
    <tr>
      <td valign="middle"><img src="docs/modes/monster.png" width="26" height="26" align="middle" alt=""></td>
      <td valign="middle"><strong>Partner&nbsp;Shuffle</strong></td>
      <td>Enter individually and change partners. Each player earns their own ranking. A good fit when players might join late or take a break.</td>
    </tr>
    <tr>
      <td valign="middle"><img src="docs/modes/whist.png" width="26" height="26" align="middle" alt=""></td>
      <td valign="middle"><strong>Full&nbsp;Partner&nbsp;Rotation</strong></td>
      <td>Play the full schedule to partner with everyone once and face everyone twice. With eight players, that takes seven rounds. Setup checks whether your roster size works.</td>
    </tr>
    <tr>
      <td valign="middle"><img src="docs/modes/robin.png" width="26" height="26" align="middle" alt=""></td>
      <td valign="middle"><strong>Round&nbsp;Robin</strong></td>
      <td>Keep your partner. Play every team in your group, or choose how many rounds fit your time.</td>
    </tr>
    <tr>
      <td valign="middle"><img src="docs/modes/swiss.png" width="26" height="26" align="middle" alt=""></td>
      <td valign="middle"><strong>Swiss&nbsp;System</strong></td>
      <td>Fixed pairs face new opponents with similar records when possible. Standings account for opponent strength when match points are tied.</td>
    </tr>
    <tr>
      <td valign="middle"><img src="docs/modes/elimination.png" width="26" height="26" align="middle" alt=""></td>
      <td valign="middle"><strong>Elimination</strong></td>
      <td>Winning pairs advance to the final. Choose a third-place match if you want the losing semifinalists to play for bronze.</td>
    </tr>
    <tr>
      <td valign="middle"><img src="docs/modes/double.png" width="26" height="26" align="middle" alt=""></td>
      <td valign="middle"><strong>Double&nbsp;Elimination</strong></td>
      <td>A first loss in the upper bracket sends a pair to the lower bracket. The two bracket winners meet in one grand final.</td>
    </tr>
    <tr>
      <td valign="middle"><img src="docs/modes/standing.png" width="26" height="26" align="middle" alt=""></td>
      <td valign="middle"><strong>Last&nbsp;One&nbsp;Standing</strong></td>
      <td>Start with lives and lose one per defeat. Partners rotate by default. Choose fixed teams to stay together until one team survives.</td>
    </tr>
    <tr>
      <td valign="middle"><img src="docs/modes/crown.svg" width="26" height="26" align="middle" alt=""></td>
      <td valign="middle"><strong>King&nbsp;of&nbsp;the&nbsp;Court</strong></td>
      <td>Two to five fixed pairs share one court. Win as challengers to take the king’s side, then win rallies there to score. Timed rounds narrow the field to a final.</td>
    </tr>
  </tbody>
</table>

## Take it to the beach

Open the app online before heading to the courts and look for **Available offline** in the footer. To keep it on your home screen, use **Share → Add to Home Screen** in Safari or the install action in your Android browser. Run the session on the organizer’s device. An exported snapshot is a shareable text copy.

For worked examples, court scheduling, score corrections and playoff timing, see the [organizer’s guide](guide/README.md). For the exact ranking calculations, open **Manual** in the app and select a format.

## Run and test locally

| Task | Command |
| --- | --- |
| Preview the app at [localhost:8000](http://localhost:8000) | `python3 -m http.server 8000 --directory docs` |
| Run tournament tests with Node.js 22 or later | `node --test` |
| Run browser tests with Google Chrome and Python 3 installed | `npm ci` followed by `npm run test:browser` |
| Preview a release build | `node scripts/build-pages.mjs` followed by `python3 -m http.server 8000 --directory dist` |

GitHub’s **Tournament rules** check exercises the starting formats, rosters of 4–24 players, 1–6 courts, and playoff draws including first-round byes. Browser tests cover the controls organizers use. GitHub Pages publishes app changes from `main`. The app footer and offline cache share a release number derived from commits affecting the published app. Local source previews show `v-dev`.

BeachVolley independently implements tournament formats described in the KickerTool manual and adapts them for beach doubles. Full Partner Rotation uses published partner-rotation schedules, including the nine-player design credited to J. D. A. Wiseman. [KickerTool format manual](https://tournament.app/manual/kickertool/modes/) · [Bill Butler’s schedule designs](https://www.durangobill.com/BridgeCyclicSolutions.html)
