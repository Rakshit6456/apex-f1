import { Slider } from '@expo/ui/community/slider';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { TYRES, advance, buildTimeline, formatLapTime, formatRaceTime, isClassified, replayColor, safetyCarAt, timeAt } from '../../lib/replay.js';
import { colors, fonts } from '../../theme';
import type { Replay, ReplayDriver } from '../../types';
import { Button, Card, Heading, Note, Segments } from '../ui';
import { PositionChart } from './PositionChart';
import { RunningOrder } from './RunningOrder';
import { TrackMap, type Timeline } from './TrackMap';
import { TyreStrategy } from './TyreStrategy';

const BASE_PACE = 5; // seconds of race shown per second at 1×
const SPEEDS = [1, 2, 5, 10, 30];

const bestLap = (driver: ReplayDriver) => {
  const times = driver.times.filter(time => time !== null);
  return times.length ? Math.min(...times) : null;
};

export function ReplayView({ replay }: { replay: Replay }) {
  // Position on the timeline: 3.5 is half way round lap 4.
  const [clock, setClock] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(2);
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<'track' | 'chart'>('track');
  const timeline: Timeline = useMemo(() => buildTimeline(replay), [replay]);

  const { totalLaps, drivers } = replay;
  const end = totalLaps + 1;
  const step = Math.floor(clock); // last completed point, used by the lap-by-lap views
  const running = playing && clock < end;
  // Few updates a second save battery; the cars glide between them. Fast playback needs
  // more, or cars would cut the corners.
  const interval = speed > 5 ? 60 : 120;

  useEffect(() => {
    if (!running) return;
    let previous = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const seconds = Math.min(now - previous, 1000) / 1000;
      previous = now;
      setClock(current => advance(timeline, current, seconds * speed * BASE_PACE));
    }, interval);
    return () => clearInterval(timer);
  }, [running, speed, timeline, interval]);

  // Stop when the user leaves the screen or the app.
  useFocusEffect(useCallback(() => {
    const listener = AppState.addEventListener('change', state => {
      if (state !== 'active') setPlaying(false);
    });
    return () => {
      listener.remove();
      setPlaying(false);
    };
  }, []));

  const select = useCallback((id: string) => setSelected(current => (current === id ? null : id)), []);
  const jump = (next: number) => {
    setPlaying(false);
    setClock(Math.min(end, Math.max(0, next)));
  };
  const togglePlay = () => {
    if (!running && clock >= end) setClock(0);
    setPlaying(!running);
  };

  const lap = Math.min(Math.ceil(clock), totalLaps); // the lap being run
  const label = clock === 0 ? 'Starting grid' : clock >= end ? 'Classification' : `Lap ${lap} of ${totalLaps}`;
  const onTrack = clock > 0 && clock < end;
  const safetyCar = onTrack ? safetyCarAt(replay, lap) : null;
  const redFlag = onTrack && replay.redFlags.includes(lap);
  const driver = drivers.find(d => d.id === selected);

  return (
    <>
      <Card>
        <View style={styles.top}>
          <Text style={styles.lap}>{label}</Text>
          {safetyCar && <Text style={[styles.flag, { backgroundColor: '#FFD12E', color: '#000' }]}>{safetyCar.type === 'SC' ? 'Safety car' : 'Virtual safety car'}</Text>}
          {redFlag && <Text style={[styles.flag, { backgroundColor: '#D31400', color: '#fff' }]}>Red flag</Text>}
          <Text style={styles.time}>{formatRaceTime(timeAt(timeline, clock))}</Text>
        </View>
        {view === 'track'
          ? <TrackMap replay={replay} timeline={timeline} clock={clock} glide={running ? interval : 0} selected={selected} onSelect={select} />
          : <PositionChart replay={replay} step={step} selected={selected} onSelect={select} />}
        <Slider
          accessibilityLabel="Race lap"
          minimumValue={0}
          maximumValue={end}
          value={clock}
          minimumTrackTintColor={colors.accent}
          maximumTrackTintColor="#3A3A3A"
          thumbTintColor={colors.accent}
          onValueChange={next => {
            // While playing, the slider can report back a value it was just given.
            if (!running || Math.abs(next - clock) > 0.5) jump(next);
          }}
          style={{ height: 44 }}
        />
        <View style={styles.controls}>
          <Button label="‹ Lap" disabled={clock === 0} onPress={() => jump(Math.ceil(clock) - 1)} />
          <View style={{ flex: 1 }}><Button primary label={running ? 'Pause' : 'Play'} onPress={togglePlay} /></View>
          <Button label="Lap ›" disabled={clock >= end} onPress={() => jump(step + 1)} />
        </View>
        <Segments options={SPEEDS.map(value => ({ value, label: `${value}×` }))} value={speed} onChange={setSpeed} />
        <Segments options={[{ value: 'track', label: 'Track map' }, { value: 'chart', label: 'Position chart' }]} value={view} onChange={setView} />
        {view === 'track' && (
          <Note>
            Cars are placed using lap times, so spots within a lap are estimates.
            {replay.trackSeason !== replay.season && ` The track shape comes from the ${replay.trackSeason} race.`}
          </Note>
        )}
      </Card>

      {driver ? (
        <Card style={{ borderColor: replayColor(driver.teamId) }}>
          <Text style={styles.driver}>{driver.name}</Text>
          <Note>{driver.team}</Note>
          <View style={styles.facts}>
            <Fact label="Grid" value={driver.grid ? String(driver.grid) : 'Pit lane'} />
            <Fact label="Result" value={isClassified(driver) ? `P${driver.finish}` : driver.status} />
            {step > 0 && step <= driver.positions.length
              ? <Fact label={`Lap ${step}`} value={formatLapTime(driver.times[step - 1])} />
              : <Fact label="Best lap" value={formatLapTime(bestLap(driver))} />}
            <Fact label="Pit stops" value={driver.pits.length ? driver.pits.map(pit => `L${pit.lap}`).join(', ') : 'None'} />
            <Fact label="Tyres" value={driver.stints?.map(s => TYRES[s.tyre].letter).join(' → ') ?? 'No data'} />
          </View>
        </Card>
      ) : (
        <Note>Tap a dot or a driver to highlight them.</Note>
      )}

      <Heading>{step === end ? 'Final classification' : 'Running order'}</Heading>
      <Card style={{ paddingHorizontal: 6 }}>
        <RunningOrder replay={replay} step={step} selected={selected} onSelect={select} />
      </Card>
      {step === end && (
        <Card>
          <Note>Arrows show places gained or lost compared with the order on the road at the flag.</Note>
          {replay.penalties.map(penalty => <Note key={`${penalty.lap}-${penalty.message}`}>Lap {penalty.lap}: {penalty.message}</Note>)}
        </Card>
      )}

      <Heading>Tyre strategy</Heading>
      <Card><TyreStrategy replay={replay} step={step} selected={selected} onSelect={select} /></Card>
    </>
  );
}

const Fact = ({ label, value }: { label: string; value: string }) => (
  <View>
    <Text style={styles.factLabel}>{label}</Text>
    <Text style={styles.fact}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 34 },
  lap: { color: colors.text, fontFamily: fonts.black, fontSize: 26, fontVariant: ['tabular-nums'] },
  flag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5, overflow: 'hidden', fontFamily: fonts.bold, fontSize: 15 },
  time: { flex: 1, textAlign: 'right', color: colors.muted, fontSize: 14, fontVariant: ['tabular-nums'] },
  controls: { flexDirection: 'row', gap: 8 },
  driver: { color: colors.text, fontFamily: fonts.black, fontSize: 26 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 22, rowGap: 8 },
  factLabel: { color: colors.muted, fontSize: 12 },
  fact: { color: colors.text, fontFamily: fonts.bold, fontSize: 18 },
});
