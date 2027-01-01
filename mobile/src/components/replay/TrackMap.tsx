import { memo, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { G, Line, Path, Polyline } from 'react-native-svg';
import { carAt, gridPosition, pointOnTrack, replayColor, safetyCarAt, smoothTrack, timeAt } from '../../lib/replay.js';
import { colors } from '../../theme';
import type { Replay } from '../../types';

const PAD = 45; // track units kept clear around the circuit
const MAX_HEIGHT = 400;
const DOT = 12;

export type Timeline = { ends: Record<string, number[]>; clock: number[]; lastFinish: number };

// The circuit with every driver moving round it. Cars are placed from their lap times,
// so where they are within a lap is an estimate. `glide` is how long, in ms, a car
// takes to reach its next place: movement stays smooth with few updates a second.
export function TrackMap({ replay, timeline, clock, glide, selected, onSelect }: {
  replay: Replay;
  timeline: Timeline;
  clock: number;
  glide: number;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const [width, setWidth] = useState(0);
  const { track, drivers, totalLaps } = replay;
  const path = useMemo(() => smoothTrack(track), [track]);
  const box = useMemo(() => ({
    width: Math.max(...track.map(p => p[0])) + PAD * 2,
    height: Math.max(...track.map(p => p[1])) + PAD * 2,
  }), [track]);
  const height = Math.min(width * (box.height / box.width), MAX_HEIGHT);
  // Track units per point on screen, and the space either side of a tall circuit.
  const unit = height ? Math.max(box.width / width, box.height / height) : 1;
  const left = (width - box.width / unit) / 2;

  const time = timeAt(timeline, clock);
  const atResult = clock >= totalLaps + 1;
  const onGrid = clock === 0;

  const cars = drivers.flatMap(driver => {
    const ends = timeline.ends[driver.id];
    const car = carAt(driver, ends, onGrid ? 0 : time, drivers.length);
    if (!car) return [];
    let { progress } = car;
    if (car.finished) {
      // Finished cars queue behind the line in classification order.
      if (!atResult && time > ends[ends.length - 1] + 4) return [];
      if (atResult) progress = -0.012 * (driver.finish - 1);
    } else if (onGrid) {
      progress = -0.012 * (gridPosition(driver, drivers.length) - 1) - 0.004;
    }
    const pitting = !car.finished && driver.pits.some(pit =>
      (pit.lap === car.lap + 1 && progress > 0.9) || (pit.lap === car.lap && progress < 0.08));
    const [x, y] = pointOnTrack(path, progress);
    return [{ driver, pitting, x: left + (x + PAD) / unit, y: (y + PAD) / unit, distance: car.lap + progress }];
  });

  // The selected driver goes on top, then the leaders. Where cars bunch up, names are
  // given out in that order, leaving out any that would cover another.
  const front = [...cars].sort((a, b) =>
    Number(b.driver.id === selected) - Number(a.driver.id === selected) || b.distance - a.distance);
  const layer = new Map(front.map((car, i) => [car.driver.id, front.length - i]));
  const named = new Set<string>();
  const taken: { x: number; y: number; width: number }[] = [];
  for (const { driver, pitting, x, y } of front) {
    const label = { x, y, width: pitting ? 50 : 28 };
    const clash = taken.some(other => x < other.x + other.width && other.x < x + label.width && Math.abs(y - other.y) < 12);
    if (clash) continue;
    taken.push(label);
    named.add(driver.id);
  }

  return (
    <View
      accessibilityLabel={`Map of ${replay.circuitName}. The running order below gives the positions as text.`}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={{ height: height || 260 }}>
      {width > 0 && (
        <>
          <Circuit track={track} box={box} width={width} height={height} unit={unit} caution={!!safetyCarAt(replay, Math.ceil(clock))} />
          {cars.map(({ driver, pitting, x, y }) => {
            const chosen = driver.id === selected;
            return (
              <Animated.View
                key={driver.id}
                style={[styles.car, {
                  zIndex: layer.get(driver.id),
                  transform: [{ translateX: x }, { translateY: y }],
                  transitionProperty: 'transform',
                  transitionDuration: glide,
                  transitionTimingFunction: 'linear',
                }]}>
                <Pressable accessibilityLabel={driver.name} hitSlop={10} onPress={() => onSelect(driver.id)}>
                  <View style={[styles.dot, { backgroundColor: replayColor(driver.teamId) }, chosen && styles.chosen]} />
                </Pressable>
                {named.has(driver.id) && (
                  <Text style={[styles.name, chosen && { fontSize: 13 }]}>{driver.code}{pitting ? ' PIT' : ''}</Text>
                )}
              </Animated.View>
            );
          })}
        </>
      )}
    </View>
  );
}

// Drawn once, so that only the cars change while the race plays.
const Circuit = memo(function Circuit({ track, box, width, height, unit, caution }: {
  track: Replay['track'];
  box: { width: number; height: number };
  width: number;
  height: number;
  unit: number;
  caution: boolean;
}) {
  const outline = [...track, track[0]].map(([x, y]) => `${x},${y}`).join(' ');
  const [startX, startY] = track[0];
  const [aheadX, aheadY] = pointOnTrack(track, 0.025);
  const heading = (Math.atan2(aheadY - startY, aheadX - startX) * 180) / Math.PI;
  return (
    <Svg width={width} height={height} viewBox={`${-PAD} ${-PAD} ${box.width} ${box.height}`}>
      <Polyline points={outline} fill="none" strokeLinejoin="round" stroke={caution ? '#FFD12E' : '#5A5A5A'} strokeWidth={12 * unit} />
      <Polyline points={outline} fill="none" strokeLinejoin="round" stroke="#262626" strokeWidth={8.5 * unit} />
      {/* The start line, with an arrow in the direction of travel */}
      <G transform={`translate(${startX} ${startY}) rotate(${heading}) scale(${unit})`}>
        <Line x1={0} x2={0} y1={-10} y2={10} stroke="#FFFFFF" strokeWidth={3} />
        <Path d="M9,-17l8,5l-8,5z" fill="#FFFFFF" />
      </G>
    </Svg>
  );
});

const styles = StyleSheet.create({
  car: { position: 'absolute', top: -DOT / 2, left: -DOT / 2 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 1.5, borderColor: colors.card },
  chosen: { borderColor: '#FFFFFF', borderWidth: 2, transform: [{ scale: 1.5 }] },
  name: {
    position: 'absolute', left: DOT + 1, top: -9, width: 60, color: '#FFFFFF', fontSize: 11, fontWeight: '700',
    textShadowColor: '#000000', textShadowRadius: 3, textShadowOffset: { width: 0, height: 0 },
  },
});
