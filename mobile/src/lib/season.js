// The season the site is built around. Bump this (and re-run `npm run sync:f1`) each year.
export const CURRENT_SEASON = 2026;
export const FIRST_SEASON = 2005;
// Previewed on the calendar once this season is over.
export const NEXT_SEASON = CURRENT_SEASON + 1;

export const SEASONS = Array.from(
    { length: CURRENT_SEASON - FIRST_SEASON + 1 },
    (_, i) => CURRENT_SEASON - i
);

// Query strings are user input and end up in API paths, so accept only known values.
export const parseSeason = (value) => {
    const season = Number(value);
    return SEASONS.includes(season) ? season : CURRENT_SEASON;
};
