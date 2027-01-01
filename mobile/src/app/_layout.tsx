import {
  BarlowCondensed_500Medium, BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold, useFonts,
} from '@expo-google-fonts/barlow-condensed';
import { NativeTabs } from 'expo-router/native-tabs';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { colors } from '../theme';
import { scheduleWidgetUpdates } from '../widgets/background';
import { updateWidgets } from '../widgets/update';

// Screen adds its own insets, so iOS must not add them a second time.
const manualInsets = Platform.OS === 'ios';

export default function Layout() {
  const [fontsLoaded, fontError] = useFonts({ BarlowCondensed_500Medium, BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold });

  useEffect(() => {
    updateWidgets().catch(error => console.error('[widgets] update failed', error));
    scheduleWidgetUpdates().catch(error => console.warn('[widgets] background updates unavailable', error));
  }, []);

  if (!fontsLoaded && !fontError) return null;
  return (
    <>
      <StatusBar style="light" />
      <NativeTabs tintColor={colors.accent} backgroundColor={colors.card}>
        <NativeTabs.Trigger name="index" disableAutomaticContentInsets={manualInsets}>
          <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="calendar" disableAutomaticContentInsets={manualInsets}>
          <NativeTabs.Trigger.Label>Calendar</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="standings" disableAutomaticContentInsets={manualInsets}>
          <NativeTabs.Trigger.Label>Standings</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="trophy.fill" md="trophy" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="results" disableAutomaticContentInsets={manualInsets}>
          <NativeTabs.Trigger.Label>Results</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="flag.checkered" md="sports_score" />
        </NativeTabs.Trigger>
        {/* Android allows five tabs at most, so the other screens are listed under More. */}
        <NativeTabs.Trigger name="more" disableAutomaticContentInsets={manualInsets}>
          <NativeTabs.Trigger.Label>More</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="ellipsis" md="more_horiz" />
        </NativeTabs.Trigger>
      </NativeTabs>
    </>
  );
}
