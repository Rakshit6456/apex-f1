import { Stack } from 'expo-router';
import { colors } from '../../theme';

// Opening one of these screens from another tab still leaves More behind it.
export const unstable_settings = { anchor: 'index' };

export default function MoreLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
