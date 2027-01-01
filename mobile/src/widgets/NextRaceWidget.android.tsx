import { Column, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, height, openURL, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';
import type { NextRaceProps } from './widgetData';

// Everything a widget uses must be declared inside it: only this function's body
// is sent to the widget process. Android supports a small set of components and
// modifiers, listed at https://docs.expo.dev/versions/latest/sdk/widgets/
const NextRaceWidget = (props: NextRaceProps) => {
  'widget';
  return (
    <Column
      verticalAlignment="center"
      modifiers={[fillMaxSize(), background('#0A0A0A'), cornerRadius(20), openURL('apexf1://'), paddingAll(14)]}>
      <Text color="#FFFFFF" maxLines={1} style={{ fontSize: 40, fontWeight: 'bold' }}>{props.count}</Text>
      <Text color="#FF1801" maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>{props.caption}</Text>
      <Spacer modifiers={[height(8)]} />
      <Text color="#FFFFFF" maxLines={1} style={{ fontSize: 15, fontWeight: 'bold' }}>{`${props.flag} ${props.name}`}</Text>
      <Text color="#9A9A9A" maxLines={1} style={{ fontSize: 12 }}>{props.dates}</Text>
    </Column>
  );
};

export default createWidget('NextRaceWidget', NextRaceWidget, {
  name: 'Next race',
  place: '',
  flag: '🏁',
  dates: 'Open Apex F1 to load',
  count: '—',
  caption: '',
});
