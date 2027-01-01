import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LineChart } from '../../components/LineChart';
import { SeasonSelect } from '../../components/Select';
import { TitleCalculator, type Entry, type Event, type Kind, type Limits } from '../../components/TitleCalculator';
import { Button, Card, Heading, Loading, Message, Note, OfflineNotice, Screen, Segments } from '../../components/ui';
import { getSeasonConstructors, getSeasonDrivers, getSeasonResults, getSeasonSchedule } from '../../lib/api';
import { buildSeason, clinchRound, compareEntries, outlook, remainingEvents } from '../../lib/championship.js';
import { CURRENT_SEASON } from '../../lib/season.js';
import { useLoader } from '../../lib/useLoader';
import { colors, fonts } from '../../theme';
import type { Race } from '../../types';
import { getTeamColor } from '../../utils/teamColors.js';

type Season = {
  rounds: { round: number; name: string }[];
  drivers: Entry[];
  constructors: Entry[];
  completed: { race: number[]; sprint: number[] };
};

async function loadSeason(year: number, force?: boolean) {
  const [results, drivers, constructors, schedule] = await Promise.all([
    getSeasonResults(year, force), getSeasonDrivers(year, force), getSeasonConstructors(year, force), getSeasonSchedule(year, force),
  ]);
  if (!results.data) return { source: results.source, season: null };

  const season: Season = buildSeason(results.data);
  const latest = season.rounds.at(-1)?.round;
  // Official totals include penalties, which race results do not show. They only
  // compare once they cover the same rounds.
  const official = {
    drivers: new Map(Number(drivers.data?.round) === latest
      ? drivers.data?.entries.map(item => [item.Driver.driverId, Number(item.points)]) : []),
    constructors: new Map(Number(constructors.data?.round) === latest
      ? constructors.data?.entries.map(item => [item.Constructor.constructorId, Number(item.points)]) : []),
  };
  const withOfficialPoints = (kind: Kind) => season[kind]
    .map(entry => ({ ...entry, points: official[kind].get(entry.id) ?? entry.points }))
    .sort(compareEntries);

  return {
    source: results.source,
    season,
    schedule: schedule.data ?? [],
    drivers: withOfficialPoints('drivers'),
    constructors: withOfficialPoints('constructors'),
    adjusted: (['drivers', 'constructors'] as const).some(kind =>
      season[kind].some(entry => (official[kind].get(entry.id) ?? entry.points) !== entry.points)),
    events: remainingEvents(schedule.data ?? [], season.completed) as Event[],
    lastOrder: results.data.races.at(-1)?.Results.map(r => r.Driver.driverId) ?? [],
  };
}

export default function TitleRace() {
  const [year, setYear] = useState(CURRENT_SEASON);
  const { result, refreshing, refresh } = useLoader(useCallback((force?: boolean) => loadSeason(year, force), [year]));

  return (
    <Screen back title="Title race" refreshing={refreshing} onRefresh={refresh}>
      <SeasonSelect value={year} onChange={setYear} />
      {!result ? <Loading /> : !result.season ? (
        <Message title="Season unavailable" body={`The ${year} results could not be loaded.`} onRetry={refresh} />
      ) : result.season.rounds.length === 0 ? (
        <Message title="No races yet" body="This opens after the first race." />
      ) : (
        <>
          <OfflineNotice source={result.source} />
          <Progression key={year} season={result.season} adjusted={result.adjusted} />
          {result.events.length > 0 ? (
            <>
              <Verdict label="Drivers’ title" entries={result.drivers} limits={outlook(result.drivers, result.events, 'drivers')} />
              <Verdict label="Constructors’ title" entries={result.constructors} limits={outlook(result.constructors, result.events, 'constructors')} />
              <TitleCalculator
                key={result.events[0].key}
                drivers={result.drivers}
                constructors={result.constructors}
                events={result.events}
                lastOrder={result.lastOrder}
              />
            </>
          ) : result.schedule.length > 0 && (
            <Recap year={year} season={result.season} schedule={result.schedule} drivers={result.drivers} constructors={result.constructors} />
          )}
        </>
      )}
    </Screen>
  );
}

// Teammates share a team colour, so lines use these colours instead.
const LINE_COLORS = ['#3987E5', '#D95926', '#199E70', '#C98500', '#D55181', '#0CA30C', '#9085E9', '#E66767'];
const firstFive = (entries: Entry[]) => Object.fromEntries(entries.slice(0, 5).map((entry, slot) => [entry.id, slot]));

function Progression({ season, adjusted }: { season: Season; adjusted: boolean }) {
  const [kind, setKind] = useState<Kind>('drivers');
  // The line colour each chosen entry keeps for as long as it is shown.
  const [slots, setSlots] = useState(() => ({ drivers: firstFive(season.drivers), constructors: firstFive(season.constructors) }));
  const [replayAt, setReplayAt] = useState<number | null>(null);

  const last = season.rounds.length - 1;
  const playing = replayAt !== null && replayAt < last;
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setReplayAt(at => (at ?? 0) + 1), 350);
    return () => clearTimeout(timer);
  }, [playing, replayAt]);

  const chosen = slots[kind];
  const full = Object.keys(chosen).length >= LINE_COLORS.length;
  const series = season[kind].filter(entry => entry.id in chosen)
    .map(entry => ({ id: entry.id, name: entry.shortName, color: LINE_COLORS[chosen[entry.id]], history: entry.history }));

  const toggle = (id: string) => setSlots(previous => {
    const next = { ...previous[kind] };
    if (id in next) delete next[id];
    else {
      const used = new Set(Object.values(next));
      next[id] = LINE_COLORS.findIndex((_, slot) => !used.has(slot));
    }
    return { ...previous, [kind]: next };
  });

  return (
    <>
      <Segments
        options={[{ value: 'drivers', label: 'Drivers' }, { value: 'constructors', label: 'Constructors' }]}
        value={kind}
        onChange={setKind}
      />
      <Card>
        <LineChart rounds={season.rounds} series={series} drawnTo={Math.min(replayAt ?? last, last)} />
        <View style={styles.chips}>
          {season[kind].map(entry => {
            const on = entry.id in chosen;
            return (
              <Pressable
                key={entry.id}
                accessibilityRole="button"
                accessibilityLabel={entry.name}
                accessibilityState={{ selected: on, disabled: !on && full }}
                disabled={!on && full}
                onPress={() => toggle(entry.id)}
                style={[styles.chip, on && { borderColor: LINE_COLORS[chosen[entry.id]] }, !on && full && { opacity: 0.4 }]}>
                <Text style={[styles.chipText, on && { color: colors.text }]}>{entry.code}</Text>
              </Pressable>
            );
          })}
        </View>
        <Button label={playing ? 'Stop' : 'Replay the season'} onPress={() => setReplayAt(playing ? null : 0)} />
        <Note>
          Tap a name to add or remove its line, up to eight.
          {adjusted && ' Some totals differ from the official standings because of penalties or other adjustments.'}
        </Note>
      </Card>
    </>
  );
}

const listNames = (entries: Entry[]) => {
  const names = entries.map(entry => entry.shortName);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join('');
};

function Verdict({ label, entries, limits }: { label: string; entries: Entry[]; limits: Limits }) {
  const [leader] = entries;
  const decided = limits[leader.id].status === 'champion';
  // With the title settled, the next fight is for second place.
  const contenders = entries.filter(e => limits[e.id].status !== 'champion' && limits[e.id].best <= (decided ? 2 : 1));
  return (
    <Card>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.champion}>{decided ? `${leader.shortName} is champion` : `${contenders.length} still in the fight`}</Text>
      <Note>
        {!decided ? `${listNames(contenders)} can still take the title.`
          : contenders.length > 1 ? `Second place is open between ${listNames(contenders)}.` : 'Second place is settled too.'}
      </Note>
    </Card>
  );
}

function Recap({ year, season, schedule, drivers, constructors }: {
  year: number;
  season: Season;
  schedule: Race[];
  drivers: Entry[];
  constructors: Entry[];
}) {
  const winners = drivers.filter(driver => driver.countback[0]).sort((a, b) => b.countback[0] - a.countback[0]);
  // Earlier seasons awarded other points, so the deciding round cannot be worked out.
  const sealed = (kind: Kind) => (year >= 2025 ? clinchRound(season, schedule, kind) : null);

  return (
    <>
      <Heading>{year} season recap</Heading>
      {([['Drivers’ champion', drivers, sealed('drivers')], ['Constructors’ champion', constructors, sealed('constructors')]] as const)
        .map(([label, [champion, runnerUp], round]) => (
          <Card key={label} style={{ borderColor: 'rgba(255,215,0,0.35)' }}>
            <Text style={[styles.label, { color: colors.gold }]}>{label}</Text>
            <Text style={styles.champion}>{champion.name}</Text>
            <Note>
              {champion.points} points and {champion.countback[0] || 0} {champion.countback[0] === 1 ? 'win' : 'wins'}
              {runnerUp && `, ${Number((champion.points - runnerUp.points).toFixed(1))} clear of ${runnerUp.shortName}`}.
              {round && ` Sealed at the ${round.name}, round ${round.round}.`}
            </Note>
          </Card>
        ))}
      <Card>
        <Text style={styles.label}>Grand Prix winners</Text>
        {winners.map(driver => (
          <View key={driver.id} style={styles.winner}>
            <Text style={styles.winnerName} numberOfLines={1}>{driver.shortName}</Text>
            <View style={{ flex: 1 }}>
              <View style={{ height: 8, borderRadius: 2, width: `${(driver.countback[0] / winners[0].countback[0]) * 100}%`, backgroundColor: getTeamColor(driver.team) }} />
            </View>
            <Text style={styles.wins}>{driver.countback[0]}</Text>
          </View>
        ))}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 38, minWidth: 48, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 1.5, borderColor: colors.line },
  chipText: { color: colors.muted, fontFamily: fonts.bold, fontSize: 16 },
  label: { color: colors.muted, fontFamily: fonts.bold, fontSize: 16 },
  champion: { color: colors.text, fontFamily: fonts.black, fontSize: 28 },
  winner: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  winnerName: { width: 96, color: colors.text, fontFamily: fonts.bold, fontSize: 17 },
  wins: { width: 24, textAlign: 'right', color: colors.text, fontFamily: fonts.bold, fontSize: 18 },
});
