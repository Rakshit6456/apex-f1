import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ReplayView } from '../../components/replay/ReplayView';
import { Select } from '../../components/Select';
import { Loading, Message, Screen } from '../../components/ui';
import { replayIndex } from '../../data/replayIndex.js';
import { loadReplay } from '../../data/replays';
import { useLoader } from '../../lib/useLoader';

// Newest first, as the latest race is the one most often wanted.
const races = [...replayIndex].reverse();

export default function ReplayScreen() {
  const params = useLocalSearchParams<{ round?: string }>();
  const [picked, setPicked] = useState<string | null>(null);
  const race = races.find(r => r.round === (picked ?? params.round)) ?? races[0];

  const { result } = useLoader(useCallback(async () => (race ? loadReplay(race.season, race.round) : null), [race]));

  return (
    <Screen back title="Race replay">
      {!race ? <Message title="No replays yet" /> : (
        <>
          <Select
            label="Race"
            value={race.round}
            options={races.map(r => ({ value: r.round, label: r.raceName, detail: `${r.season}, round ${r.round}` }))}
            onChange={setPicked}
          />
          {result ? <ReplayView key={`${result.season}-${result.round}`} replay={result} /> : <Loading />}
        </>
      )}
    </Screen>
  );
}
