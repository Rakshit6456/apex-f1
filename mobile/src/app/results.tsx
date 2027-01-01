import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Select, SeasonSelect } from '../components/Select';
import { Button, Card, Heading, Loading, Message, Note, OfflineNotice, Screen } from '../components/ui';
import { replayIndex } from '../data/replayIndex.js';
import { getRaceResults, getSeasonSchedule } from '../lib/api';
import { getPractice, hasPractice, type Practice } from '../lib/openf1';
import { CURRENT_SEASON } from '../lib/season.js';
import { useLoader } from '../lib/useLoader';
import { colors, fonts } from '../theme';
import type { Race, RaceResults, Result } from '../types';
import { getCountryFlag } from '../utils/flags.js';
import { getPodiumColor } from '../utils/podiumColors.js';
import { hasRaceFinished, isRetirement } from '../utils/race.js';
import { getTeamColor } from '../utils/teamColors.js';

export default function ResultsScreen() {
  const [season, setSeason] = useState(CURRENT_SEASON);
  // Until a race is picked, show the latest one that has been run.
  const [round, setRound] = useState<string | null>(null);

  const { result, refreshing, refresh } = useLoader(useCallback(async (force?: boolean) => {
    const schedule = await getSeasonSchedule(season, force);
    const races = schedule.data ?? [];
    const race = races.find(r => r.round === round) ?? races.findLast(r => hasRaceFinished(r)) ?? races[0];
    return { races, race, results: race ? await getRaceResults(season, race.round, force) : null };
  }, [season, round]));

  // The pickers stay usable while another race loads.
  const [races, setRaces] = useState<Race[]>([]);
  if (result && result.races !== races) setRaces(result.races);
  const selected = result?.race?.round ?? round ?? '';

  return (
    <Screen title="Results" refreshing={refreshing} onRefresh={refresh}>
      <SeasonSelect
        value={season}
        onChange={year => {
          setSeason(year);
          setRound(null);
        }}
      />
      {races.length > 0 && races[0].season === String(season) && (
        <Select
          label="Race"
          value={selected}
          options={races.map(race => ({
            value: race.round,
            label: `${getCountryFlag(race.Circuit.Location.country)} ${race.raceName}`,
            detail: `Round ${race.round}`,
          }))}
          onChange={setRound}
        />
      )}
      {!result ? <Loading /> : !result.race || !result.results ? (
        <Message title="Season unavailable" body={`The ${season} calendar could not be loaded.`} onRetry={refresh} />
      ) : result.results.data ? (
        <>
          <OfflineNotice source={result.results.source} />
          <Report results={result.results.data} />
          {hasPractice(result.race) && <PracticeTimes key={`${season}-${result.race.round}`} race={result.race} />}
        </>
      ) : !hasRaceFinished(result.race) ? (
        <Message title="Race yet to begin" body="Results appear here after the race." />
      ) : result.results.source === 'unavailable' ? (
        <Message title="Results unavailable" body="The F1 data service could not be reached." onRetry={refresh} />
      ) : (
        <Message title="Results not published yet" onRetry={refresh} />
      )}
    </Screen>
  );
}

const code = ({ Driver }: Result) => Driver.code ?? Driver.familyName.slice(0, 3).toUpperCase();

function Report({ results: race }: { results: RaceResults }) {
  const { Results } = race;
  const winner = Results[0];
  const fastest = Results.find(r => r.FastestLap?.rank === '1');
  const hasReplay = replayIndex.some(r => r.season === race.season && r.round === race.round);

  return (
    <>
      <Card>
        <Text style={styles.race}>{race.raceName}</Text>
        <Note>
          {race.Circuit.circuitName}, {race.Circuit.Location.locality}{'\n'}
          {new Date(`${race.date}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}
        </Note>
        <View style={styles.podium}>
          {[1, 0, 2].map(place => Results[place] && (
            <View key={place} style={styles.step}>
              <Text style={[styles.podiumCode, { color: getPodiumColor(place + 1) }]}>{code(Results[place])}</Text>
              <View style={[styles.block, { height: [84, 62, 46][place], borderTopColor: getPodiumColor(place + 1) }]}>
                <Text style={styles.podiumPlace}>{place + 1}</Text>
              </View>
            </View>
          ))}
        </View>
        <View style={styles.stats}>
          <Stat label="Fastest lap" value={fastest?.FastestLap?.Time.time ?? '—'} detail={fastest?.Driver.familyName} />
          <Stat label="Laps" value={winner.laps} />
          <Stat label="Retired" value={String(Results.filter(r => isRetirement(r.status)).length)} />
        </View>
        {hasReplay && (
          <Button
            primary
            label="Watch replay"
            onPress={() => router.push({ pathname: '/more/replay', params: { round: race.round } }, { withAnchor: true })}
          />
        )}
      </Card>
      <Heading>Classification</Heading>
      <View>{Results.map(result => <ResultRow key={result.Driver.driverId} result={result} />)}</View>
    </>
  );
}

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.small}>{label}</Text>
      <Text style={styles.stat}>{value}</Text>
      {detail && <Text style={styles.small}>{detail}</Text>}
    </View>
  );
}

function ResultRow({ result }: { result: Result }) {
  const grid = Number(result.grid);
  const change = grid - Number(result.position);
  const isFastest = result.FastestLap?.rank === '1';
  return (
    <View style={styles.row}>
      <Text style={[styles.position, { color: getPodiumColor(Number(result.positionText)) ?? colors.muted }]}>{result.positionText}</Text>
      <View style={[styles.bar, { backgroundColor: getTeamColor(result.Constructor.name) }]} />
      <View style={{ flex: 1 }}>
        <Text style={styles.name} numberOfLines={1}>{result.Driver.givenName} {result.Driver.familyName}</Text>
        <Text style={styles.small} numberOfLines={1}>
          {result.Constructor.name} · {grid ? `Grid ${grid}` : 'Pit lane'}
          {grid > 0 && change !== 0 && (
            <Text style={{ color: change > 0 ? colors.up : colors.down }}> {change > 0 ? '▲' : '▼'}{Math.abs(change)}</Text>
          )}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={styles.points}>{Number(result.points) > 0 ? `+${result.points}` : '0'}</Text>
        <Text style={[styles.small, isFastest && { color: '#C77DFF' }]}>
          {result.Time?.time ?? result.status}{isFastest ? ' · FL' : ''}
        </Text>
      </View>
    </View>
  );
}

function PracticeTimes({ race }: { race: Race }) {
  const [state, setState] = useState<'idle' | 'loading' | 'failed' | Practice[]>('idle');
  const load = async () => {
    setState('loading');
    setState(await getPractice(race).catch(error => {
      console.warn('[openf1] practice', error);
      return 'failed' as const;
    }));
  };

  if (state === 'loading') return <Loading />;
  if (state === 'failed') return <Message title="Practice times unavailable" body="The OpenF1 service limits free access while a session is live." onRetry={load} />;
  if (state === 'idle') return <Button label="Show practice times" onPress={load} />;
  if (!state.length) return <Note>No practice times were found for this race.</Note>;
  return state.map(session => (
    <Card key={session.name}>
      <Text style={styles.name}>{session.name}</Text>
      {session.top.map((driver, index) => (
        <View key={driver.number} style={styles.practice}>
          <Text style={styles.position}>{index + 1}</Text>
          <View style={[styles.bar, { backgroundColor: driver.color }]} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>{driver.name}</Text>
            <Text style={styles.small}>{driver.team}</Text>
          </View>
          <Text style={styles.points}>{driver.time}</Text>
        </View>
      ))}
    </Card>
  ));
}

const styles = StyleSheet.create({
  race: { color: colors.text, fontFamily: fonts.black, fontSize: 28 },
  podium: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: 8 },
  step: { flex: 1, alignItems: 'center' },
  podiumCode: { fontFamily: fonts.black, fontSize: 26 },
  block: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.05)', borderTopWidth: 3 },
  podiumPlace: { color: colors.text, fontFamily: fonts.black, fontSize: 28 },
  stats: { flexDirection: 'row', gap: 12, marginVertical: 8 },
  stat: { color: colors.text, fontFamily: fonts.bold, fontSize: 22 },
  small: { color: colors.muted, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.line },
  practice: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  position: { width: 26, color: colors.muted, fontFamily: fonts.bold, fontSize: 21, fontVariant: ['tabular-nums'] },
  bar: { width: 4, height: 34, borderRadius: 2 },
  name: { color: colors.text, fontFamily: fonts.bold, fontSize: 19 },
  points: { color: colors.text, fontFamily: fonts.bold, fontSize: 19, fontVariant: ['tabular-nums'] },
});
