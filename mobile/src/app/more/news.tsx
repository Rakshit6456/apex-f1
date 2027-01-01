import { Image } from 'expo-image';
import { openBrowserAsync } from 'expo-web-browser';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Loading, Message, Note, OfflineNotice, Screen } from '../../components/ui';
import { getNews } from '../../lib/api';
import { timeAgo } from '../../lib/newsFeed.js';
import { useLoader } from '../../lib/useLoader';
import { colors, fonts } from '../../theme';
import type { Article } from '../../types';

const open = (link: string) =>
  openBrowserAsync(link, { toolbarColor: colors.card, controlsColor: colors.accent }).catch(error => console.warn('[news] could not open', error));

export default function News() {
  const { result, refreshing, refresh } = useLoader(getNews);
  return (
    <Screen back title="News" refreshing={refreshing} onRefresh={refresh}>
      {!result ? <Loading /> : !result.data ? (
        <Message title="News unavailable" body="None of the news sites could be reached." onRetry={refresh} />
      ) : (
        <>
          <OfflineNotice source={result.source} />
          {result.data.map((article, index) => <Story key={article.link} article={article} featured={index === 0} />)}
          <Note>Stories from Motorsport.com, The Race and BBC Sport. Tapping one opens it on their site.</Note>
        </>
      )}
    </Screen>
  );
}

function Story({ article, featured }: { article: Article; featured: boolean }) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => open(article.link)}
      style={({ pressed }) => [styles.card, !featured && styles.compact, pressed && { opacity: 0.6 }]}>
      {article.image && <Image source={article.image} contentFit="cover" transition={150} style={featured ? styles.large : styles.small} />}
      <View style={styles.text}>
        <Text style={[styles.title, featured && { fontSize: 25, lineHeight: 28 }]} numberOfLines={featured ? 4 : 3}>{article.title}</Text>
        {featured && <Text style={styles.description} numberOfLines={3}>{article.description}</Text>}
        <Text style={styles.source}>{[article.source, timeAgo(article.published)].filter(Boolean).join(' · ')}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  compact: { flexDirection: 'row' },
  large: { width: '100%', aspectRatio: 16 / 9 },
  small: { width: 112, minHeight: 104 },
  text: { flex: 1, padding: 12, gap: 6, justifyContent: 'center' },
  title: { color: colors.text, fontFamily: fonts.bold, fontSize: 18, lineHeight: 21 },
  description: { color: colors.muted, fontSize: 14, lineHeight: 19 },
  source: { color: colors.muted, fontSize: 12 },
});
