import { useState } from 'react';
import { Text } from 'react-native';
import { Loading, OfflineNotice, Screen, Segments, StandingRow } from '../components/ui';
import { getConstructorStandings, getDriverStandings } from '../lib/api';
import { CURRENT_SEASON } from '../lib/season.js';
import { useLoader } from '../lib/useLoader';
import { colors } from '../theme';
import { getTeamColor } from '../utils/teamColors.js';

async function loadStandings(force?: boolean) {
  const [drivers, constructors] = await Promise.all([getDriverStandings(force), getConstructorStandings(force)]);
  return { drivers, constructors };
}

const winsLabel = (wins: string) => `${wins} ${wins === '1' ? 'win' : 'wins'}`;

export default function StandingsScreen() {
  const { result, refreshing, refresh } = useLoader(loadStandings);
  const [view, setView] = useState<'drivers' | 'constructors'>('drivers');

  if (!result) return <Screen title="Standings" refreshing={false} onRefresh={refresh}><Loading /></Screen>;

  const { source, data } = result[view];
  return (
    <Screen title="Standings" refreshing={refreshing} onRefresh={refresh}>
      <Segments
        options={[{ value: 'drivers', label: 'Drivers' }, { value: 'constructors', label: 'Constructors' }]}
        value={view}
        onChange={setView}
      />
      <OfflineNotice source={source} />
      <Text style={{ color: colors.muted }}>{CURRENT_SEASON} season, after round {data.round}</Text>
      {view === 'drivers'
        ? result.drivers.data.entries.map((item, index) => {
            const team = item.Constructors.at(-1)?.name ?? '';
            return (
              <StandingRow
                key={item.Driver.driverId}
                position={item.position ?? String(index + 1)}
                name={`${item.Driver.givenName} ${item.Driver.familyName}`}
                detail={`${team} · ${winsLabel(item.wins)}`}
                points={item.points}
                color={getTeamColor(team)}
              />
            );
          })
        : result.constructors.data.entries.map((item, index) => (
            <StandingRow
              key={item.Constructor.constructorId}
              position={item.position ?? String(index + 1)}
              name={item.Constructor.name}
              detail={winsLabel(item.wins)}
              points={item.points}
              color={getTeamColor(item.Constructor.name)}
            />
          ))}
    </Screen>
  );
}
