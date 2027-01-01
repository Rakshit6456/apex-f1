import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Loading, OfflineNotice, Screen, Segments } from '../components/ui';
import { getNextSchedule, getSchedule } from '../lib/api';
import { CURRENT_SEASON, NEXT_SEASON } from '../lib/season.js';
import { useLoader } from '../lib/useLoader';
import { colors, fonts } from '../theme';
import type { Race, Session } from '../types';
import { getCountryFlag } from '../utils/flags.js';
import { formatDateRange, hasRaceFinished } from '../utils/race.js';

async function loadCalendars(force?: boolean) {
  const [current, next] = await Promise.all([getSchedule(force), getNextSchedule(force)]);
  return { current, next };
}

const seasonOver = (races: Race[]) => races.length > 0 && races.every(race => hasRaceFinished(race));

export default function Calendar() {
  const { result, refreshing, refresh } = useLoader(loadCalendars);
  // Until a season is picked, show the one with races left to run.
  const [picked, setPicked] = useState<number | null>(null);

  if (!result) return <Screen title="Calendar" refreshing={false} onRefresh={refresh}><Loading /></Screen>;

  const season = picked ?? (seasonOver(result.current.data) ? NEXT_SEASON : CURRENT_SEASON);
  const { data: races, source } = season === CURRENT_SEASON ? result.current : result.next;
  const nextRound = races.find(race => !hasRaceFinished(race))?.round;

  return (
    <Screen title="Calendar" refreshing={refreshing} onRefresh={refresh}>
      <Segments
        options={[CURRENT_SEASON, NEXT_SEASON].map(year => ({ value: year, label: String(year) }))}
        value={season}
        onChange={setPicked}
      />
      <OfflineNotice source={source} />
      {races.map(race => (
        <RaceCard key={`${race.season}-${race.round}`} race={race} isNext={race.round === nextRound} />
      ))}
    </Screen>
  );
}

function RaceCard({ race, isNext }: { race: Race; isNext: boolean }) {
  const [open, setOpen] = useState(false);
  const sessions: [string, Session | undefined][] = [
    ['Practice 1', race.FirstPractice],
    ['Practice 2', race.SecondPractice],
    ['Practice 3', race.ThirdPractice],
    ['Sprint qualifying', race.SprintQualifying],
    ['Sprint', race.Sprint],
    ['Qualifying', race.Qualifying],
    ['Race', race],
  ];
  // Session times are published closer to the season; without them there is nothing to open.
  const timed = sessions
    .flatMap(([name, session]) => (session?.date && session.time ? [{ name, start: new Date(`${session.date}T${session.time}`) }] : []))
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  return (
    <Pressable
      accessibilityRole={timed.length ? 'button' : undefined}
      accessibilityState={timed.length ? { expanded: open } : undefined}
      disabled={!timed.length}
      onPress={() => setOpen(!open)}
      style={[styles.card, isNext && { borderColor: colors.accent }, hasRaceFinished(race) && { opacity: 0.6 }]}>
      <View style={styles.top}>
        <Text style={styles.flag}>{getCountryFlag(race.Circuit.Location.country)}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>{race.raceName}</Text>
          <Text style={styles.detail} numberOfLines={1}>
            Round {race.round} · {race.Circuit.Location.locality}{race.Sprint ? ' · Sprint' : ''}
          </Text>
        </View>
        <Text style={[styles.dates, isNext && { color: colors.accent }]}>{formatDateRange(race)}</Text>
      </View>
      {open && timed.map(({ name, start }) => (
        <View key={name} style={styles.session}>
          <Text style={styles.sessionText}>{name}</Text>
          <Text style={styles.sessionText}>
            {start.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
          </Text>
        </View>
      ))}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.line, padding: 14, gap: 8 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flag: { fontSize: 28 },
  name: { color: colors.text, fontFamily: fonts.bold, fontSize: 21 },
  detail: { color: colors.muted, fontSize: 13 },
  dates: { color: colors.text, fontFamily: fonts.bold, fontSize: 17 },
  session: { flexDirection: 'row', justifyContent: 'space-between' },
  sessionText: { color: colors.text, fontSize: 14 },
});
