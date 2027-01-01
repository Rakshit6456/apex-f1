import { memo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { gridPosition, isClassified, replayColor, runningOrder } from '../../lib/replay.js';
import { colors } from '../../theme';
import type { Replay, ReplayDriver } from '../../types';
import type { Row } from './RunningOrder';

const ROW = 17;
const MARGIN = { top: 14, bottom: 24, left: 24, right: 36 };

// Position (down) against laps (across), up to the current step.
export const PositionChart = memo(function PositionChart({ replay, step, selected, onSelect }: {
  replay: Replay;
  step: number;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const [width, setWidth] = useState(0);
  const { drivers, totalLaps } = replay;
  const result = totalLaps + 1;
  const plotWidth = Math.max(width - MARGIN.left - MARGIN.right, 50);
  const bottom = MARGIN.top + ROW * (drivers.length - 1);
  const height = bottom + MARGIN.bottom;
  const x = (at: number) => MARGIN.left + (at / result) * plotWidth;
  const y = (position: number) => MARGIN.top + (position - 1) * ROW;

  const trace = (driver: ReplayDriver) => {
    const points = [[0, gridPosition(driver, drivers.length)]];
    driver.positions.slice(0, step).forEach((position, i) => points.push([i + 1, position]));
    if (step === result && isClassified(driver)) points.push([result, driver.finish]);
    return points;
  };
  const states = new Map((runningOrder(replay, step) as Row[]).map(row => [row.driver.id, row.state]));
  // The selected driver is drawn last so that nothing covers it.
  const ordered = [...drivers].sort((a, b) => Number(a.id === selected) - Number(b.id === selected));

  return (
    <View
      accessibilityLabel="Race positions by lap. The running order below gives the positions as text."
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={{ height }}>
      {width > 0 && (
        <Svg width={width} height={height}>
          {replay.safetyCars?.filter(period => period.from <= step).map(period => (
            <Rect
              key={`${period.type}-${period.from}`}
              x={x(period.from - 0.5)}
              y={MARGIN.top - 8}
              width={x(Math.min(period.to, step) + 0.5) - x(period.from - 0.5)}
              height={bottom - MARGIN.top + 16}
              fill="#FFD12E"
              opacity={0.12}
            />
          ))}
          {replay.redFlags.filter(lap => lap <= step).map(lap => (
            <Line key={lap} x1={x(lap)} x2={x(lap)} y1={MARGIN.top - 8} y2={bottom + 8} stroke={colors.accent} strokeWidth={2} />
          ))}
          {drivers.map((_, i) => (
            <G key={i}>
              <Line x1={MARGIN.left} x2={MARGIN.left + plotWidth} y1={y(i + 1)} y2={y(i + 1)} stroke="#222222" />
              <SvgText x={MARGIN.left - 7} y={y(i + 1) + 4} textAnchor="end" fontSize={11} fill="#898781">{i + 1}</SvgText>
            </G>
          ))}
          {[1, Math.round(totalLaps / 2), totalLaps].map(lap => (
            <SvgText key={lap} x={x(lap)} y={height - 3} textAnchor="middle" fontSize={11} fill="#898781">{lap}</SvgText>
          ))}
          {ordered.map(driver => {
            const color = replayColor(driver.teamId);
            const chosen = driver.id === selected;
            const points = trace(driver);
            const [lastStep, lastPosition] = points[points.length - 1];
            const atResult = step === result;
            const dotX = x(atResult ? result : lastStep);
            const dotY = y(atResult ? driver.finish : lastPosition);
            const left = !atResult && ['out', 'dns'].includes(states.get(driver.id) ?? '');
            return (
              <G key={driver.id} onPress={() => onSelect(driver.id)}>
                <Polyline
                  points={points.map(([at, position]) => `${x(at)},${y(position)}`).join(' ')}
                  fill="none"
                  stroke={color}
                  strokeWidth={chosen ? 3.5 : 1.5}
                  strokeOpacity={chosen ? 1 : 0.55}
                  strokeLinejoin="round"
                />
                {left ? (
                  // A cross marks where a car left the race.
                  <Path d={`M${dotX - 4},${dotY - 4}l8,8m0,-8l-8,8`} stroke={color} strokeWidth={2} />
                ) : (
                  <>
                    <Circle cx={dotX} cy={dotY} r={chosen ? 6 : 4.5} fill={color} stroke={chosen ? '#FFFFFF' : colors.card} strokeWidth={1.5} />
                    <SvgText x={dotX + 8} y={dotY + 4} fontSize={11} fontWeight={chosen ? '900' : '600'} fill={chosen ? '#FFFFFF' : '#C3C2B7'}>
                      {driver.code}
                    </SvgText>
                  </>
                )}
              </G>
            );
          })}
        </Svg>
      )}
    </View>
  );
});
