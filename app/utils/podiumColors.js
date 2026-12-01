// Gold, silver and bronze for the top three places. Other places get no special colour.
const PODIUM_COLORS = { 1: '#F2C14E', 2: '#A9BACB', 3: '#D08A4E' };

export const getPodiumColor = (position) => PODIUM_COLORS[position];
