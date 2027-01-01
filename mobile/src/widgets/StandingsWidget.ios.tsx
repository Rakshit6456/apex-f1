import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, frame, lineLimit, monospacedDigit, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { StandingsProps } from './widgetData';

// Everything a widget uses must be declared inside it: only this function's body
// is sent to the widget process.
const StandingsWidget = (props: StandingsProps, environment: WidgetEnvironment) => {
  'widget';
  const wide = environment.widgetFamily === 'systemMedium';
  return (
    <VStack
      alignment="leading"
      spacing={4}
      modifiers={[
        containerBackground('#0A0A0A', 'widget'),
        widgetURL('apexf1://standings'),
        frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
      ]}>
      <Text modifiers={[font({ weight: 'bold', size: 11 }), foregroundStyle('#FF1801'), lineLimit(1)]}>{props.title}</Text>
      {props.rows.map(row => (
        <HStack key={row.code} spacing={6}>
          <Text modifiers={[font({ size: 13 }), foregroundStyle('#9A9A9A'), frame({ width: 14, alignment: 'leading' })]}>
            {row.position}
          </Text>
          <Text modifiers={[font({ weight: 'bold', size: 14 }), foregroundStyle(row.color), lineLimit(1)]}>
            {wide ? row.name : row.code}
          </Text>
          <Spacer />
          <Text modifiers={[font({ weight: 'bold', size: 14 }), monospacedDigit(), foregroundStyle('#FFFFFF')]}>{row.points}</Text>
        </HStack>
      ))}
    </VStack>
  );
};

export default createWidget<StandingsProps>('StandingsWidget', StandingsWidget, { title: 'Open Apex F1 to load', rows: [] });
