import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';
import { getDriverStandings, getNextSchedule, getSchedule } from '../lib/api';
import { CURRENT_SEASON } from '../lib/season.js';
import { nextRaceProps, nextRaceTimeline, standingsProps } from './widgetData';

// Expo Go and the browser have no widget code, and loading it there would crash.
export const widgetsSupported = Platform.OS !== 'web' && !isRunningInExpoGo();

// To add a widget: list it in app.json, create its .ios.tsx and .android.tsx files,
// then update it here.
export async function updateWidgets(force?: boolean) {
  if (!widgetsSupported) return;
  const [schedule, nextSchedule, drivers] = await Promise.all([
    getSchedule(force), getNextSchedule(force), getDriverStandings(force),
  ]);
  const { default: NextRaceWidget } = require('./NextRaceWidget') as typeof import('./NextRaceWidget');
  const { default: StandingsWidget } = require('./StandingsWidget') as typeof import('./StandingsWidget');

  const races = [...schedule.data, ...nextSchedule.data];
  const now = new Date();
  if (Platform.OS === 'ios') NextRaceWidget.updateTimeline(nextRaceTimeline(races, now));
  // Android cannot schedule entries, so the background task moves its countdown on.
  else NextRaceWidget.updateSnapshot(nextRaceProps(races, now));

  StandingsWidget.updateSnapshot(standingsProps(drivers.data, CURRENT_SEASON));
}
