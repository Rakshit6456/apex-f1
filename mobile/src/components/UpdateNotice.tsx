import { reloadAsync, useUpdates } from 'expo-updates';
import { Button, Card, Note } from './ui';

// The app downloads a new version by itself, then uses it from the next start. This
// offers to start it straight away.
export function UpdateNotice() {
  const { isUpdatePending } = useUpdates();
  if (!isUpdatePending) return null;
  return (
    <Card>
      <Note>A new version of the app has been downloaded.</Note>
      <Button primary label="Restart to update" onPress={() => reloadAsync()} />
    </Card>
  );
}
