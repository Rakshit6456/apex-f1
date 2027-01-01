import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LineChart } from '../../components/LineChart';
import { SeasonSelect, Select } from '../../components/Select';
import { Card, Heading, Loading, Message, Note, OfflineNotice, Screen } from '../../components/ui';
import { getQualifying, getSeasonDrivers, getSeasonResults } from '../../lib/api';
import { buildSeason } from '../../lib/championship.js';
import { qualifyingRecord, raceRecord, roundByRound } from '../../lib/headToHead.js';
import { seasonTotals } from '../../lib/results.js';
import { CURRENT_SEASON } from '../../lib/season.js';
import { useLoader } from '../../lib/useLoader';
import { colors, fonts } from '../../theme';
import type { DriverStanding } from '../../types';

type Pair = [string, string];
type RoundDriver = { total: number; gained: number; finish: string; qualified: number | null };

export default function HeadToHead() {
  const [season, setSeason] = useState(CURRENT_SEASON);
  const [picked, setPicked] = useState<Pair | null>(null);
  const { result, refreshing, refresh } = useLoader(useCallback((force?: boolean) => getSeasonDrivers(season, force), [season]));

  const drivers = result?.data?.entries ?? [];
  const has = (id?: string) => drivers.some(d => d.Driver.driverId === id);
  // Start with the top two, and keep a chosen pair when both also raced that season.
  const pair: Pair | null = picked && picked.every(has) ? picked
    : drivers.length > 1 ? [drivers[0].Driver.driverId, drivers[1].Driver.driverId] : null;
  const options = drivers.map(d => ({
    value: d.Driver.driverId,
    label: `${d.Driver.givenName} ${d.Driver.familyName}`,
    detail: d.Constructors.at(-1)?.name,
  }));

  return (
    <Screen back title="Head-to-head" refreshing={refreshing} onRefresh={refresh}>
      <SeasonSelect value={season} onChange={setSeason} />
      {!result ? <Loading /> : !pair ? (
        <Message title="Drivers unavailable" body={`The ${season} drivers could not be loaded.`} onRetry={refresh} />
      ) : (
        <>
          <OfflineNotice source={result.source} />
          {/* Choosing the driver on the other side swaps the two. */}
          <Select label="First driver" value={pair[0]} options={options} onChange={id => setPicked([id, id === pair[1] ? pair[0] : pair[1]])} />
          <Select label="Second driver" value={pair[1]} options={options} onChange={id => setPicked([id === pair[0] ? pair[1] : pair[0], id])} />
          <Comparison
            season={season}
            first={drivers.find(d => d.Driver.driverId === pair[0])!}
            second={drivers.find(d => d.Driver.driverId === pair[1])!}
          />
        </>
      )}
    </Screen>
  );
}

function Comparison({ season, first, second }: { season: number; first: DriverStanding; second: DriverStanding }) {
  const [a, b] = [first.Driver.driverId, second.Driver.driverId];
  const { result, refresh } = useLoader(useCallback(async (force?: boolean) => {
    const [results, ...qualifying] = await Promise.all([
      getSeasonResults(season, force), getQualifying(season, a, force), getQualifying(season, b, force),
    ]);
    return { results, qualifying: qualifying.map(q => q.data) };
  }, [season, a, b]));

  if (!result) return <Loading />;
  const { data } = result.results;
  if (!data) return <Message title="Results unavailable" body="The F1 data service could not be reached." onRetry={refresh} />;

  const names = [first, second].map(d => d.Driver.familyName);
  const totals = [a, b].map(id => seasonTotals(data.races, id));
  const [firstQualifying, secondQualifying] = result.qualifying;
  const qualifying: [Record<string, number>, Record<string, number>] | null =
    firstQualifying && secondQualifying ? [firstQualifying, secondQualifying] : null;
  const poles = (rounds: Record<string, number> | null) => (rounds ? Object.values(rounds).filter(p => p === 1).length : null);

  const built = buildSeason(data);
  const rounds: { round: number; name: string; drivers: RoundDriver[] }[] = roundByRound(built, data.races, [a, b], qualifying);
  const race = raceRecord(data.races, [a, b]);
  const quali = qualifying && qualifyingRecord(qualifying);
  const gap = Math.abs(Number(first.points) - Number(second.points));

  return (
    <>
      <Card>
        <View style={styles.sides}>
          {[first, second].map((driver, side) => (
            <View key={driver.Driver.driverId} style={{ flex: 1, alignItems: side ? 'flex-end' : 'flex-start' }}>
              <Text style={styles.small}>{driver.Driver.givenName}</Text>
              <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit>{driver.Driver.familyName}</Text>
              <Text style={styles.small} numberOfLines={1}>{totals[side].team} · #{totals[side].number}</Text>
              <Text style={[styles.points, { color: LINES[side] }]}>{driver.points}</Text>
            </View>
          ))}
        </View>
        <Text style={[styles.small, { textAlign: 'center' }]}>{gap === 0 ? 'Level on points' : `${gap} points apart`}</Text>
      </Card>

      {quali ? (
        <RecordCard title="Qualified ahead" names={names} wins={quali.wins} note={[
          `Over ${quali.counted} Grand Prix qualifying sessions.`,
          quali.notShared > 0 && `${quali.notShared} left out: only one has a result.`,
        ]} />
      ) : (
        <Message title="Qualifying record unavailable" onRetry={refresh} />
      )}
      <RecordCard title="Finished ahead" names={names} wins={race.wins} note={[
        `Over ${race.counted} Grands Prix where both were classified.`,
        race.unclassified > 0 && `${race.unclassified} left out: one or both not classified.`,
        race.notShared > 0 && `${race.notShared} left out: only one entered.`,
      ]} />

      <Card>
        <StatRow label="Wins" values={[Number(first.wins), Number(second.wins)]} />
        <StatRow label="Podiums" values={[totals[0].podiums, totals[1].podiums]} />
        <StatRow label="Poles" values={[poles(firstQualifying), poles(secondQualifying)]} />
        <StatRow label="Fastest laps" values={[totals[0].fastestLaps, totals[1].fastestLaps]} />
        <StatRow label="Championship" values={[first, second].map(d => (d.position ? Number(d.position) : null))} lowIsBetter />
      </Card>

      <Heading>Points round by round</Heading>
      <Card>
        <LineChart
          rounds={rounds}
          series={[a, b].map((id, side) => ({ id, name: names[side], color: LINES[side], history: rounds.map(r => r.drivers[side].total) }))}
          detail={(id, index) => {
            const { gained, finish, qualified } = rounds[index].drivers[id === a ? 0 : 1];
            return `+${gained} · ${finish}${qualified ? ` · Q${qualified}` : ''}`;
          }}
        />
        <Note>
          Drag across the chart to read a round: points scored, race finish and qualifying position (Q). Totals include sprints, but not later penalties.
        </Note>
      </Card>
    </>
  );
}

const LINES = ['#5B9DF0', '#F07C45'];

function RecordCard({ title, names, wins, note }: { title: string; names: string[]; wins: number[]; note: (string | false)[] }) {
  return (
    <Card>
      <Text style={styles.label}>{title}</Text>
      <View style={styles.record}>
        <Text style={styles.recordName} numberOfLines={1}>{names[0]}</Text>
        <Text style={styles.score}>{wins[0]} – {wins[1]}</Text>
        <Text style={[styles.recordName, { textAlign: 'right' }]} numberOfLines={1}>{names[1]}</Text>
      </View>
      <Split values={wins} />
      <Note>{note.filter(Boolean).join(' ')}</Note>
    </Card>
  );
}

function StatRow({ label, values, lowIsBetter }: { label: string; values: (number | null)[]; lowIsBetter?: boolean }) {
  const [x, y] = values;
  const better = x === null || y === null || x === y ? null : (x < y) === !!lowIsBetter ? 0 : 1;
  const cell = (side: number) => (
    <Text style={[styles.stat, side === 1 && { textAlign: 'right' }, better === side && { color: colors.text }]}>
      {values[side] === null ? '—' : lowIsBetter ? `P${values[side]}` : values[side]}
    </Text>
  );
  return (
    <View style={{ gap: 4 }}>
      <View style={styles.record}>
        {cell(0)}
        <Text style={styles.label}>{label}</Text>
        {cell(1)}
      </View>
      {!lowIsBetter && x !== null && y !== null && <Split values={[x, y]} />}
    </View>
  );
}

// Two bars that share the width in proportion.
const Split = ({ values }: { values: number[] }) => (
  <View style={styles.split}>
    {values.map((value, side) => <View key={side} style={{ flex: value || 0.02, backgroundColor: value ? LINES[side] : colors.line, borderRadius: 2 }} />)}
  </View>
);

const styles = StyleSheet.create({
  sides: { flexDirection: 'row', gap: 16 },
  small: { color: colors.muted, fontSize: 13 },
  name: { color: colors.text, fontFamily: fonts.black, fontSize: 26 },
  points: { fontFamily: fonts.black, fontSize: 40, fontVariant: ['tabular-nums'] },
  label: { color: colors.muted, fontFamily: fonts.bold, fontSize: 16, textAlign: 'center' },
  record: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recordName: { flex: 1, color: colors.text, fontFamily: fonts.bold, fontSize: 18 },
  score: { color: colors.text, fontFamily: fonts.black, fontSize: 36, fontVariant: ['tabular-nums'] },
  stat: { flex: 1, color: colors.muted, fontFamily: fonts.bold, fontSize: 22, fontVariant: ['tabular-nums'] },
  split: { flexDirection: 'row', height: 5, gap: 3 },
});
