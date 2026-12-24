// Hand-picked moments for the home page. Photos are from Formula1.com.
const IMAGES = 'https://media.formula1.com/image/upload';

// `crop` holds any framing transform, so the same photo can be requested at any width.
export const highlightImage = ({ crop, path }, width) =>
  `${IMAGES}/${crop ? `${crop}/` : ''}c_lfill,w_${width}/q_auto/v1740000001/${path}`;

// Shown in the hero once the season is over.
export const championPhoto2026 = {
  driverId: 'antonelli', alt: 'Kimi Antonelli lifts the winner’s trophy on the podium at Monza',
  crop: 't_16by9Centre', path: 'trackside-images/2026/F1_Grand_Prix_of_Italy/2293816491.webp',
};

export const highlights2026 = [
  {
    round: 1, place: 'Australia', title: 'A New Era Roars',
    detail: 'The new rules arrive, and Russell leads a Mercedes one-two in Melbourne.',
    crop: 't_16by9North', path: 'trackside-images/2026/F1_Grand_Prix_Of_Australia/2265360510.webp',
  },
  {
    round: 2, place: 'China', title: 'The Prodigy Arrives',
    detail: 'Antonelli takes a maiden win at 19, the first of five in a row.',
    path: 'fom-website/2026/China/16x9%20single%20image%20-%202026-03-15T084953.472.webp',
  },
  {
    round: 7, place: 'Barcelona', title: 'Forza, Sir Lewis',
    detail: 'Hamilton wins his first Grand Prix in Ferrari red.',
    path: 'trackside-images/2026/F1_Grand_Prix_of_Barcelona_Catalunya/2281547669.webp',
  },
  {
    round: 9, place: 'Great Britain', title: 'Silverstone Turns Scarlet',
    detail: 'Leclerc claims his first British Grand Prix victory.',
    crop: 't_16by9North', path: 'fom-website/2026/Great%20Britain/GettyImages-2284754602.webp',
  },
  {
    round: 13, place: 'Italy', focus: 'object-bottom', title: 'Nineteenth to Immortal',
    detail: 'Antonelli wins his home race from 19th on the grid.',
    crop: 't_16by9Centre', path: 'trackside-images/2026/F1_Grand_Prix_of_Italy/2293816491.webp',
  },
  {
    round: 16, place: 'Malaysia', title: 'The Bull Awakens',
    detail: 'Verstappen masters a rain-hit Sepang for his first win of the season.',
    crop: 't_16by9North', path: 'trackside-images/2026/F1_Grand_Prix_of_Bahrain_in_Malaysia/2298510158.webp',
  },
  {
    round: 19, place: 'Mexico City', title: 'Il Nuovo Re',
    detail: 'Third place makes Antonelli the youngest world champion in history.',
    crop: 't_16by9North', path: 'trackside-images/2026/F1_Grand_Prix_of_Mexico/2303039189.webp',
  },
  {
    round: 20, place: 'São Paulo', focus: 'object-bottom', title: 'Last to the Limelight',
    detail: 'Verstappen charges from 21st on the grid to second.',
    crop: 't_16by9Centre', path: 'trackside-images/2026/F1_Grand_Prix_of_Brazil/2304169637.webp',
  },
  {
    round: 21, place: 'Las Vegas', title: 'Chaos Under Neon',
    detail: '35 lead changes on the Strip, and Verstappen comes out on top.',
    crop: 't_16by9North', path: 'trackside-images/2026/F1_Grand_Prix_of_Las_Vegas/2306298852.webp',
  },
  {
    round: 23, place: 'Abu Dhabi', title: 'The Final Lap Heist',
    detail: 'Verstappen passes Piastri on the penultimate lap of the season.',
    path: 'fom-website/2026/Abu%20Dhabi/AbuDhabiLowdown.webp',
  },
];
