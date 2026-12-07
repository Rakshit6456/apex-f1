// The 2027 calendar, typed in from the FIA and Formula1.com announcement of 16 September 2026.
// It is only used until the API publishes the season. Dates are local race days, with no
// session times yet. https://www.formula1.com/en/racing/2027
import { addDays } from '../utils/race.js';

// [race, race day (MM-DD), sprint weekend, circuit id, circuit, locality, country]
const ROUNDS = [
    ['Bahrain Grand Prix', '03-14', true, 'bahrain', 'Bahrain International Circuit', 'Sakhir', 'Bahrain'],
    ['Saudi Arabian Grand Prix', '03-21', false, 'jeddah', 'Jeddah Corniche Circuit', 'Jeddah', 'Saudi Arabia'],
    ['Australian Grand Prix', '04-04', true, 'albert_park', 'Albert Park Grand Prix Circuit', 'Melbourne', 'Australia'],
    ['Japanese Grand Prix', '04-11', true, 'suzuka', 'Suzuka Circuit', 'Suzuka', 'Japan'],
    ['Chinese Grand Prix', '04-18', false, 'shanghai', 'Shanghai International Circuit', 'Shanghai', 'China'],
    ['Miami Grand Prix', '05-02', false, 'miami', 'Miami International Autodrome', 'Miami', 'USA'],
    ['Canadian Grand Prix', '05-23', true, 'villeneuve', 'Circuit Gilles Villeneuve', 'Montreal', 'Canada'],
    ['Monaco Grand Prix', '06-06', true, 'monaco', 'Circuit de Monaco', 'Monte Carlo', 'Monaco'],
    ['Portuguese Grand Prix', '06-20', false, 'portimao', 'Autódromo Internacional do Algarve', 'Portimão', 'Portugal'],
    ['British Grand Prix', '07-04', true, 'silverstone', 'Silverstone Circuit', 'Silverstone', 'UK'],
    ['Austrian Grand Prix', '07-11', false, 'red_bull_ring', 'Red Bull Ring', 'Spielberg', 'Austria'],
    ['Belgian Grand Prix', '07-25', false, 'spa', 'Circuit de Spa-Francorchamps', 'Spa', 'Belgium'],
    ['Hungarian Grand Prix', '08-01', false, 'hungaroring', 'Hungaroring', 'Budapest', 'Hungary'],
    ['Italian Grand Prix', '09-05', true, 'monza', 'Autodromo Nazionale di Monza', 'Monza', 'Italy'],
    ['Spanish Grand Prix', '09-12', false, 'madring', 'Madring', 'Madrid', 'Spain'],
    ['Azerbaijan Grand Prix', '09-26', false, 'baku', 'Baku City Circuit', 'Baku', 'Azerbaijan'],
    ['Turkish Grand Prix', '10-03', false, 'istanbul', 'Istanbul Park', 'Istanbul', 'Turkey'],
    ['Singapore Grand Prix', '10-10', false, 'marina_bay', 'Marina Bay Street Circuit', 'Marina Bay', 'Singapore'],
    ['United States Grand Prix', '10-24', false, 'americas', 'Circuit of the Americas', 'Austin', 'USA'],
    ['Mexico City Grand Prix', '10-31', false, 'rodriguez', 'Autódromo Hermanos Rodríguez', 'Mexico City', 'Mexico'],
    ['São Paulo Grand Prix', '11-07', true, 'interlagos', 'Autódromo José Carlos Pace', 'São Paulo', 'Brazil'],
    ['Las Vegas Grand Prix', '11-20', false, 'vegas', 'Las Vegas Strip Street Circuit', 'Las Vegas', 'USA'],
    ['Qatar Grand Prix', '12-05', true, 'losail', 'Lusail International Circuit', 'Lusail', 'Qatar'],
    ['Abu Dhabi Grand Prix', '12-12', true, 'yas_marina', 'Yas Marina Circuit', 'Abu Dhabi', 'UAE'],
];

export const calendar2027 = ROUNDS.map(([raceName, day, sprint, circuitId, circuitName, locality, country], index) => {
    const date = `2027-${day}`;
    return {
        season: '2027',
        round: String(index + 1),
        raceName,
        date,
        // A weekend starts two days before its race, which is all the date range needs.
        FirstPractice: { date: addDays(date, -2) },
        ...(sprint && { Sprint: {} }),
        Circuit: { circuitId, circuitName, Location: { locality, country } },
    };
});
