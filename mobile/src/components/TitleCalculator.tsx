import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { POINTS, outlook, projectStandings } from '../lib/championship.js';
import { colors, fonts } from '../theme';
import { getPodiumColor } from '../utils/podiumColors.js';
import { Select } from './Select';
import { Button, Card, Heading, Note, Segments } from './ui';

export type Kind = 'drivers' | 'constructors';
export type Entry = {
  id: string; name: string; shortName: string; code: string; team?: string; teamId?: string;
  points: number; countback: number[]; history: number[];
};
export type Event = { key: string; round: number; type: 'race' | 'sprint'; raceName: string; date: string };
export type Limits = Record<string, { maxPoints: number; best: number; worst: number; status: 'champion' | 'contender' | 'out' }>;

const eventName = (event: Event) => `${event.raceName.replace('Grand Prix', 'GP')} · ${event.type === 'sprint' ? 'Sprint' : 'Race'}`;

// Pick finishing orders for the sessions still to come, and see the standings they give.
export function TitleCalculator({ drivers, constructors, events, lastOrder }: {
  drivers: Entry[];
  constructors: Entry[];
  events: Event[];
  lastOrder: string[];
}) {
  const [kind, setKind] = useState<Kind>('drivers');
  const [picks, setPicks] = useState<Record<string, string[]>>({});
  const [eventKey, setEventKey] = useState(events[0].key);

  const entries = kind === 'drivers' ? drivers : constructors;
  const limits: Limits = useMemo(() => outlook(entries, events, kind), [entries, events, kind]);
  const projected: (Entry & { gained: number; currentPosition: number })[] = projectStandings(entries, events, picks, kind, drivers);
  const event = events.find(e => e.key === eventKey) ?? events[0];
  const places = POINTS[event.type];
  const options = [{ value: '', label: 'Not chosen' }, ...drivers.map(d => ({ value: d.id, label: d.name, detail: d.team }))];

  const choose = (index: number, driverId: string) => setPicks(previous => {
    // A driver can only finish once, so choosing them again moves them.
    const order = places.map((_, i) => previous[event.key]?.[i] ?? '').map(id => (id === driverId ? '' : id));
    order[index] = driverId;
    return { ...previous, [event.key]: order };
  });
  const fill = (order: string[]) => setPicks(previous => ({ ...previous, [event.key]: order.slice(0, places.length) }));

  return (
    <>
      <Heading>Title calculator</Heading>
      <Select label="Session" value={event.key} options={events.map(e => ({ value: e.key, label: eventName(e), detail: `Round ${e.round}` }))} onChange={setEventKey} />
      <View style={styles.buttons}>
        <Button label="As last race" onPress={() => fill(lastOrder)} />
        <Button label="As standings" onPress={() => fill(drivers.map(d => d.id))} />
        <Button label="Clear" onPress={() => fill([])} />
      </View>
      <Card>
        {places.map((points, index) => (
          <View key={index} style={styles.pick}>
            <Text style={styles.position}>P{index + 1}</Text>
            <View style={{ flex: 1 }}>
              <Select label={`P${index + 1}`} value={picks[event.key]?.[index] ?? ''} options={options} onChange={id => choose(index, id)} />
            </View>
            <Text style={styles.gained}>+{points}</Text>
          </View>
        ))}
      </Card>
      <Segments
        options={[{ value: 'drivers', label: 'Drivers' }, { value: 'constructors', label: 'Constructors' }]}
        value={kind}
        onChange={setKind}
      />
      <View>
        {projected.map((entry, index) => {
          const limit = limits[entry.id];
          const moved = entry.currentPosition - (index + 1);
          return (
            <View key={entry.id} style={styles.row}>
              <Text style={[styles.position, { color: getPodiumColor(index + 1) ?? colors.muted }]}>{index + 1}</Text>
              <Text style={[styles.moved, { color: moved > 0 ? colors.up : colors.down }]}>
                {moved ? `${moved > 0 ? '▲' : '▼'}${Math.abs(moved)}` : ''}
              </Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{entry.shortName}</Text>
                <Text style={[styles.small, limit.status !== 'out' && { color: colors.gold }]}>
                  {limit.status === 'champion' ? 'Champion'
                    : `${limit.status === 'contender' ? 'Title chance · ' : ''}${limit.best === limit.worst ? `P${limit.best}` : `P${limit.best} to P${limit.worst}`}`}
                </Text>
              </View>
              {entry.gained > 0 && <Text style={styles.small}>+{entry.gained}</Text>}
              <Text style={styles.points}>{entry.points}</Text>
            </View>
          );
        })}
      </View>
      <Note>
        The range under each name is where they can still finish. It comes from the real standings and the points left, not from your picks.
      </Note>
    </>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  position: { width: 30, color: colors.muted, fontFamily: fonts.bold, fontSize: 20 },
  moved: { width: 26, fontSize: 12 },
  name: { color: colors.text, fontFamily: fonts.bold, fontSize: 19 },
  small: { color: colors.muted, fontSize: 13 },
  gained: { width: 34, textAlign: 'right', color: colors.gold, fontSize: 14 },
  points: { minWidth: 44, textAlign: 'right', color: colors.text, fontFamily: fonts.bold, fontSize: 21, fontVariant: ['tabular-nums'] },
});
