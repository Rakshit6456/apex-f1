import { Box, Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, openURL, paddingAll, width } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';
import type { StandingsProps } from './widgetData';

// Everything a widget uses must be declared inside it: only this function's body
// is sent to the widget process. Android widgets have no flexible spacer, so each
// row's points sit in a second layer aligned to the right edge.
const StandingsWidget = (props: StandingsProps) => {
  'widget';
  return (
    <Column
      modifiers={[
        fillMaxSize(), background('#0A0A0A'), cornerRadius(20), openURL('apexf1://standings'), paddingAll(14),
      ]}>
      <Text color="#FF1801" maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>{props.title}</Text>
      <Spacer modifiers={[height(6)]} />
      {props.rows.map(row => (
        <Box key={row.code} modifiers={[fillMaxWidth(), height(26)]}>
          <Row>
            <Text color="#9A9A9A" style={{ fontSize: 14 }} modifiers={[width(22)]}>{row.position}</Text>
            <Text color={row.color} maxLines={1} style={{ fontSize: 15, fontWeight: 'bold' }}>{row.name}</Text>
          </Row>
          <Box contentAlignment="topEnd" modifiers={[fillMaxWidth()]}>
            <Text color="#FFFFFF" style={{ fontSize: 15, fontWeight: 'bold' }}>{row.points}</Text>
          </Box>
        </Box>
      ))}
    </Column>
  );
};

export default createWidget<StandingsProps>('StandingsWidget', StandingsWidget, { title: 'Open Apex F1 to load', rows: [] });
