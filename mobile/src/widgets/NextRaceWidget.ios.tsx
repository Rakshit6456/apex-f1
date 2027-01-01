import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { NextRaceProps } from './widgetData';

// Everything a widget uses must be declared inside it: only this function's body
// is sent to the widget process.
const NextRaceWidget = (props: NextRaceProps, environment: WidgetEnvironment) => {
  'widget';
  const RED = '#FF1801';
  const WHITE = '#FFFFFF';
  const GREY = '#9A9A9A';
  const root = [containerBackground('#0A0A0A', 'widget'), widgetURL('apexf1://')];
  const fill = frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'leading' });

  if (environment.widgetFamily === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" modifiers={[...root, fill]}>
        <Text modifiers={[font({ weight: 'bold', size: 15 }), lineLimit(1)]}>{props.name}</Text>
        <Text modifiers={[font({ size: 14 })]}>{`${props.count} ${props.caption}`}</Text>
        <Text modifiers={[font({ size: 12 })]}>{props.dates}</Text>
      </VStack>
    );
  }

  const countdown = (
    <VStack alignment="leading" spacing={0}>
      <Text modifiers={[font({ weight: 'heavy', size: 44 }), foregroundStyle(WHITE), lineLimit(1), minimumScaleFactor(0.6)]}>
        {props.count}
      </Text>
      <Text modifiers={[font({ weight: 'bold', size: 11 }), foregroundStyle(RED)]}>{props.caption}</Text>
    </VStack>
  );
  const details = (
    <VStack alignment="leading" spacing={2}>
      <Text modifiers={[font({ weight: 'bold', size: 15 }), foregroundStyle(WHITE), lineLimit(1), minimumScaleFactor(0.7)]}>
        {`${props.flag} ${props.name}`}
      </Text>
      <Text modifiers={[font({ size: 12 }), foregroundStyle(GREY), lineLimit(1)]}>{props.dates}</Text>
    </VStack>
  );

  if (environment.widgetFamily === 'systemMedium') {
    return (
      <HStack spacing={20} modifiers={[...root, fill]}>
        {countdown}
        <VStack alignment="leading" spacing={2}>
          {details}
          <Text modifiers={[font({ size: 12 }), foregroundStyle(GREY), lineLimit(1)]}>{props.place}</Text>
        </VStack>
        <Spacer />
      </HStack>
    );
  }

  return (
    <VStack alignment="leading" modifiers={[...root, fill]}>
      {countdown}
      <Spacer />
      {details}
    </VStack>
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
