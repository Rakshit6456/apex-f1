// The parts of the Jolpi/Ergast responses the app reads.
export type Session = { date?: string; time?: string };

export type Race = {
  season: string;
  round: string;
  raceName: string;
  date: string;
  time?: string;
  Circuit: {
    circuitId: string;
    circuitName: string;
    Location: { locality: string; country: string };
  };
  FirstPractice?: Session;
  SecondPractice?: Session;
  ThirdPractice?: Session;
  SprintQualifying?: Session;
  Sprint?: Session;
  Qualifying?: Session;
};

export type Team = { constructorId: string; name: string; nationality: string };

export type DriverStanding = {
  position?: string;
  points: string;
  wins: string;
  Driver: { driverId: string; code?: string; givenName: string; familyName: string };
  Constructors: Team[];
};

export type ConstructorStanding = {
  position?: string;
  points: string;
  wins: string;
  Constructor: Team;
};

export type Standings<T> = { round: string | null; entries: T[] };

export type Result = {
  number: string;
  position: string;
  positionText: string;
  points: string;
  grid: string;
  laps: string;
  status: string;
  Driver: { driverId: string; code?: string; givenName: string; familyName: string };
  Constructor: { constructorId: string; name: string };
  Time?: { time: string };
  FastestLap?: { rank?: string; lap: string; Time: { time?: string } };
};

type Weekend = Pick<Race, 'season' | 'round' | 'raceName' | 'date' | 'Circuit'>;
export type RaceResults = Weekend & { Results: Result[] };
export type SprintResults = Weekend & { SprintResults: Result[] };
export type SeasonResults = { races: RaceResults[]; sprints: SprintResults[] };

export type Article = {
  source: string;
  title: string;
  description: string;
  link: string;
  published: number;
  image: string | null;
};

export type Tyre = 'SOFT' | 'MEDIUM' | 'HARD' | 'INTERMEDIATE' | 'WET' | 'UNKNOWN';

export type ReplayDriver = {
  id: string;
  code: string;
  name: string;
  team: string;
  teamId: string;
  grid: number;
  finish: number;
  classified: string;
  status: string;
  positions: number[];
  times: (number | null)[];
  stints: { from: number; to: number; tyre: Tyre; age: number | null }[] | null;
  pits: { lap: number }[];
};

export type Replay = {
  season: string;
  round: string;
  raceName: string;
  circuitName: string;
  totalLaps: number;
  safetyCars: { type: 'SC' | 'VSC'; from: number; to: number }[] | null;
  redFlags: number[];
  penalties: { lap: number; message: string }[];
  track: [number, number, number][];
  trackSeason: string;
  drivers: ReplayDriver[];
};

// live: from the API. cached: an earlier API response, because the API could not be
// reached. bundled: the copy shipped with the app. unavailable: none of these.
export type Source = 'live' | 'cached' | 'bundled' | 'unavailable';
export type Loaded<T> = { data: T; source: Source };
