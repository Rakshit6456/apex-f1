# Apex F1 mobile

The Apex F1 dashboard as an iOS and Android app, with home screen widgets. Built with Expo SDK 58.

| Part | What it does |
| --- | --- |
| Home | Next race countdown, champion, top five |
| Calendar | This season and the next, with session times in your time zone |
| Standings | Drivers and constructors |
| Results | Any race since 2005: podium, classification, practice times |
| Title race | Points by round, title calculator, season recap |
| Head-to-head | Two drivers compared across a season |
| Race replay | Every 2026 race, lap by lap, with tyres and safety cars |
| News | Motorsport.com, The Race and BBC Sport |
| Next race widget | Days until the next Grand Prix (home screen, and iPhone lock screen) |
| Standings widget | Championship top five |

Screens work offline from the last saved response. The 2026 season and its replays are also bundled with the app; older seasons and news need a connection the first time.

## Running it

| Goal | Command | Needs |
| --- | --- | --- |
| Preview in a browser | `npm run web` | Nothing. No widgets, and browsers block the news feeds |
| Try it on a phone | `npm run start:go` | The Expo Go app. No widgets |
| Android app with widgets | `npm run build:android` | A free Expo account. Builds in the cloud |
| iPhone app with widgets | `npm run build:ios` | A paid Apple Developer account. Builds in the cloud |

`npm test` checks the championship, results, replay, news and widget logic. `npm run typecheck` checks types.

## Updating the app on your phone

Race data refreshes by itself. For changes to the app:

| What changed | Command |
| --- | --- |
| Screens, text, styles, bundled data | `npm run push:update` |
| A native package, `app.json`, or a widget added | `npm run build:android`, then install the new build |

A pushed update downloads when the app is opened, and is used from the next time it starts. More shows a button to restart straight away.

Each build only accepts updates made for the same native code. If a pushed update never arrives, the native code has changed: make a new build.

## Adding a widget

1. Add it to the `expo-widgets` list in `app.json`.
2. Copy `src/widgets/StandingsWidget.ios.tsx` and `.android.tsx`, and change the layout. The name passed to `createWidget` must match `app.json`.
3. Send it data in `src/widgets/update.ts`.

Keep every constant and helper inside the widget function: only that function reaches the widget. A new widget needs a new build.

iPhone widgets follow a schedule set two weeks ahead. Android has no such schedule, so its countdown changes when the app opens or the background task runs (every three hours at most, when the system allows).

## Code shared with the website

`npm run sync:website` copies the shared logic, the season's results and the replays from the apex-f1 website (`../f1` unless you pass another path). Do not edit those copies here; `scripts/sync-website.mjs` lists them.

For a new season, update the website first, change the 2026 file names in `scripts/sync-website.mjs` and `src/lib/api.ts`, then run the sync.

This is an unofficial fan project and is not associated with Formula 1.
