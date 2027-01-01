# Apex F1

Your pit wall, anywhere: a Formula 1 dashboard built with Next.js, with a mobile app in [`mobile`](mobile/README.md).

[Website](https://apexf1-hub.vercel.app) · [Download for Android](https://github.com/Rakshit6456/apex-f1/releases/latest/download/apex-f1.apk)

## What's inside

| Page | What it shows |
| --- | --- |
| Home | Next race countdown (or the champion), season highlights, standings and recent results |
| Calendar | Every round, with session times in your time zone and circuit history, plus a preview of next season |
| Results | Race classifications from 2005 onwards |
| Standings | Driver and constructor tables by season |
| Title Race | Points progression, plus a title calculator during the season and a recap after it |
| Replay | Lap-by-lap race replay with pit stops, safety cars and tyres |
| Head-to-Head | Two drivers compared across a season |
| News | Formula 1 stories from Motorsport.com, The Race and BBC Sport, newest first |

## Running it

Use Node 22.12 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000.

## Commands

| Command | What it does |
| --- | --- |
| `npm run build` | Production build |
| `npm run lint` | Lint the code |
| `npm test` | Test the championship calculations |
| `npm run sync:f1` | Refresh the saved schedule, results and standings in `app/data` |
| `npm run sync:replay` | Fetch replays for races not saved yet |

## Data

- Results and standings come from the [Jolpi (Ergast) API](https://api.jolpi.ca/ergast/f1). If it fails, the current season falls back to the saved copy in `app/data`.
- Practice times, safety cars, driver photos and replay details come from [OpenF1](https://openf1.org).
- The 2027 preview uses the announced dates in `app/data/calendar2027.js` until the API publishes that season. If a race moves before then, edit that file.
- Season highlights are written by hand in `app/data/highlights2026.js`. Their photos belong to Formula1.com.

## Settings

All optional.

| Variable | Use |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Your domain, for link previews and the sitemap. Vercel's production URL is used if unset. |
| `ERGAST_BASE_URL`, `OPENF1_BASE_URL`, `NEWS_FEED_URL` | Point at a different data source |

## Starting a new season

1. Change `CURRENT_SEASON` in `app/lib/season.js`.
2. Change `YEAR` in `scripts/syncResults.js` and `scripts/syncReplays.js`, and the file names `syncResults.js` writes.
3. Update the `2026` data imports in `app/lib/data.js`.
4. Replace or hide the season highlights.
5. Run both sync commands.

This is an unofficial fan project and is not associated with Formula 1.
