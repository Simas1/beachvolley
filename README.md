# BeachVolley

A mobile-first beach volleyball tournament desk in English and Lithuanian. All runtime assets are served by GitHub Pages. There are no external libraries, services, accounts or build steps.

## Run a session

Enter one player per line for Mexicano, or one fixed pair per line for Round Robin, Swiss or Knockout. Choose courts and a first-to scoring target. Each scheduled match is one set. Reach the target with at least a two-point lead. At 20–20 in a set to 21, continue until one side leads by two. Each wave uses the available courts once. Complete the wave before moving to the next one.

- **Mexicano** groups nearby ranked players, rotating partners within each group. The suggested round count is the shortest schedule of at least three rounds that gives everyone the same number of matches. The time estimate multiplies sequential waves by the minutes per match (default 15), excluding breaks.
- **Round Robin** schedules every pair of teams once, with a rotating bye for odd rosters.
- **Swiss** pairs by standing, preferring opponents with fewer previous meetings. A bye gives one ranking win without changing match or point totals.
- **Knockout** seeds in registration order. Top seeds get any first-round byes. Winners advance until one team remains.

Scores can be corrected until the next round starts. Export a text snapshot to share current results and generated rounds. Copies remain independent. Tournament data lives in the current tab’s session storage. Browsers can restore sessions. Use **End session** to explicitly erase a tournament. Downloaded copies remain with their recipients.

## GitHub Pages

In repository **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, select **main** and **/docs**, then **Save**. GitHub publishes changes pushed to that folder. Open https://simas1.github.io/beachvolley/ after deployment.

For iPhone, open in Safari and use **Share → Add to Home Screen**. On Android use the install option in the browser menu. Open the installed app online once and wait for **Available offline** before leaving the network. The service worker caches only the application files. Bump the cache version in docs/sw.js whenever changing the app shell.

## Local development

Run `python3 -m http.server 8000 --directory docs` and open http://localhost:8000/. Run `node --test` with Node 22 or later to exercise tournament logic.
