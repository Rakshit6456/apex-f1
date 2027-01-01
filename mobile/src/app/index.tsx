import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Loading, OfflineNotice, Screen, StandingRow } from '../components/ui';
import { getDriverStandings, getNextSchedule, getSchedule } from '../lib/api';
import { crownedChampion } from '../lib/championship.js';
import { CURRENT_SEASON } from '../lib/season.js';
import { useLoader } from '../lib/useLoader';
import { colors, fonts } from '../theme';
import type { DriverStanding, Race } from '../types';
import { getCountryFlag } from '../utils/flags.js';
import { formatDateRange, getRaceStart, hasRaceFinished } from '../utils/race.js';
import { getTeamColor } from '../utils/teamColors.js';
import { daysToRace } from '../widgets/widgetData';

async function loadHome(force?: boolean) {
  const [schedule, nextSchedule, drivers] = await Promise.all([
    getSchedule(force), getNextSchedule(force), getDriverStandings(force),
  ]);
  return { schedule, nextSchedule, drivers };
}

export default function Home() {
  const { result, refreshing, refresh } = useLoader(loadHome);
  const [now, setNow] = useState(() => new Date());

  // The countdown shows minutes at most, so a slow tick is enough and saves battery.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(timer);
  }, []);

  if (!result) return <Screen title="Apex F1" refreshing={false} onRefresh={refresh}><Loading /></Screen>;

  const { schedule, nextSchedule, drivers } = result;
  const race = [...schedule.data, ...nextSchedule.data].find(r => !hasRaceFinished(r, now));
  const champion: { entry: DriverStanding; margin: number | null } | null = crownedChampion(schedule.data, drivers.data, now);

  return (
    <Screen title="Apex F1" refreshing={refreshing} onRefresh={refresh}>
      <OfflineNotice source={drivers.source} />
      {race && <NextRace race={race} now={now} />}
      {champion && (
        <View style={styles.card}>
          <Text style={[styles.label, { color: colors.gold }]}>{CURRENT_SEASON} world champion</Text>
          <Text style={styles.heading}>{champion.entry.Driver.givenName} {champion.entry.Driver.familyName}</Text>
          <Text style={styles.body}>
            {champion.entry.points} points{champion.margin ? `, ${champion.margin} clear` : ''}
          </Text>
        </View>
      )}
      <View style={styles.card}>
        <Text style={styles.label}>{CURRENT_SEASON} top five</Text>
        {drivers.data.entries.slice(0, 5).map((item, index) => (
          <StandingRow
            key={item.Driver.driverId}
            position={item.position ?? String(index + 1)}
            name={`${item.Driver.givenName} ${item.Driver.familyName}`}
            detail={item.Constructors.at(-1)?.name ?? ''}
            points={item.points}
            color={getTeamColor(item.Constructors.at(-1)?.name)}
          />
        ))}
      </View>
    </Screen>
  );
}

function NextRace({ race, now }: { race: Race; now: Date }) {
  const { locality, country } = race.Circuit.Location;
  const minutes = Math.floor((getRaceStart(race).getTime() - now.getTime()) / 60_000);
  // Without a start time only whole days are known.
  const parts = race.time
    ? [[Math.floor(minutes / 1440), 'days'], [Math.floor(minutes / 60) % 24, 'hrs'], [minutes % 60, 'min']] as const
    : [[daysToRace(race, now), 'days']] as const;

  return (
    <View style={[styles.card, { backgroundColor: '#B51200', borderColor: 'transparent' }]}>
      <Text style={[styles.label, { color: '#FFD9D4' }]}>Next race · Round {race.round}</Text>
      <Text style={styles.heading}>{getCountryFlag(country)} {race.raceName}</Text>
      <Text style={[styles.body, { color: '#FFD9D4' }]}>{locality}, {country} · {formatDateRange(race)} {race.season}</Text>
      {minutes < 0 ? (
        <Text style={styles.count}>Race under way</Text>
      ) : (
        <View style={styles.countdown}>
          {parts.map(([value, unit]) => (
            <Text key={unit} style={styles.count}>{value}<Text style={styles.unit}> {unit}</Text></Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 4 },
  label: { color: colors.muted, fontFamily: fonts.bold, fontSize: 16 },
  heading: { color: '#fff', fontFamily: fonts.black, fontSize: 30, lineHeight: 34 },
  body: { color: colors.muted, fontSize: 14 },
  countdown: { flexDirection: 'row', gap: 20 },
  count: { color: '#fff', fontFamily: fonts.black, fontSize: 48, fontVariant: ['tabular-nums'] },
  unit: { fontFamily: fonts.medium, fontSize: 20 },
});
