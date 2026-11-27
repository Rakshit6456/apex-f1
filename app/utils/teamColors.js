// Checked in order, so a more specific name must come before a shorter one it contains.
const TEAM_COLORS = [
    ['Red Bull', '#3671C6'],
    ['Mercedes', '#27F4D2'],
    ['Ferrari', '#E80020'],
    ['McLaren', '#FF8000'],
    ['Aston Martin', '#229971'],
    ['Alpine', '#FF87BC'],
    ['Williams', '#64C4FF'],
    ['RB F1', '#6692FF'],
    ['Haas', '#B6BABD'],
    ['Audi', '#F50537'],
    ['Cadillac', '#C9CDD3'],
    ['BMW Sauber', '#FFFFFF'],
    ['Sauber', '#52E252'],
    ['AlphaTauri', '#5E8FAA'],
    ['Racing Point', '#F596C8'],
    ['Force India', '#F596C8'],
    ['Renault', '#FFF500'],
    ['Toro Rosso', '#469BFF'],
    ['Marussia', '#EF1B24'],
    ['Lotus', '#FFB800'],
    ['Caterham', '#2E8B57'],
    ['HRT', '#B2945E'],
    ['Virgin', '#CC0000'],
    ['Toyota', '#E21B20'],
    ['Honda', '#E21B20'],
    ['Super Aguri', '#E21B20'],
    ['Spyker', '#FF8700'],
    ['MF1', '#EE1C23'],
    ['BAR', '#FFFFFF'],
    ['Jordan', '#FFF200'],
    ['Minardi', '#F5D300'],
];

export const getTeamColor = (teamName) => {
    if (teamName === 'RB') return '#6692FF';
    return TEAM_COLORS.find(([name]) => teamName?.includes(name))?.[1] || '#AAAAAA';
};
