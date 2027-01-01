import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CURRENT_SEASON, SEASONS } from '../lib/season.js';
import { colors, fonts } from '../theme';

const ROW = 52;

export type Option<T> = { value: T; label: string; detail?: string };

// A field that opens a list to choose from.
export function Select<T extends string | number>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const index = options.findIndex(option => option.value === value);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${options[index]?.label ?? 'none'}`}
        onPress={() => setOpen(true)}
        style={styles.field}>
        <Text style={styles.value} numberOfLines={1}>{options[index]?.label ?? label}</Text>
        <Text style={styles.arrow}>▾</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable accessibilityLabel="Close" style={styles.backdrop} onPress={() => setOpen(false)} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom }]}>
          <Text accessibilityRole="header" style={styles.title}>{label}</Text>
          <FlatList
            data={options}
            keyExtractor={option => String(option.value)}
            getItemLayout={(_, i) => ({ length: ROW, offset: ROW * i, index: i })}
            initialScrollIndex={Math.max(0, index - 2)}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: item.value === value }}
                onPress={() => {
                  setOpen(false);
                  onChange(item.value);
                }}
                style={styles.option}>
                <Text style={[styles.value, item.value === value && { color: colors.accent }]} numberOfLines={1}>{item.label}</Text>
                {item.detail && <Text style={styles.detail}>{item.detail}</Text>}
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </>
  );
}

const seasons = SEASONS.map(year => ({ value: year, label: `${year} season`, detail: year === CURRENT_SEASON ? 'Latest' : undefined }));

export const SeasonSelect = ({ value, onChange }: { value: number; onChange: (season: number) => void }) => (
  <Select label="Season" value={value} options={seasons} onChange={onChange} />
);

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingHorizontal: 14, backgroundColor: colors.card, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  value: { flex: 1, color: colors.text, fontFamily: fonts.bold, fontSize: 18 },
  arrow: { color: colors.muted, fontSize: 16 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { maxHeight: '65%', backgroundColor: '#1B1B1B', borderTopLeftRadius: 18, borderTopRightRadius: 18 },
  title: { color: colors.muted, fontFamily: fonts.bold, fontSize: 17, padding: 16 },
  option: { height: ROW, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, borderTopWidth: 1, borderTopColor: colors.line },
  detail: { color: colors.muted, fontSize: 13 },
});
