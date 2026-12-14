import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { BackBar } from '@/components/BackBar';
import { timeAgo } from '@/components/news';
import { Body, Card, Heading, s } from '@/components/ui';
import { getStory } from '@/lib/api';
import { useColors } from '@/lib/theme';
import type { NewsItem } from '@/lib/types';

export default function Story() {
  const c = useColors();
  const { id, symbol } = useLocalSearchParams<{ id: string; symbol?: string }>();
  const [story, setStory] = useState<NewsItem | null | undefined>(undefined);

  useEffect(() => {
    let live = true;
    getStory(id, symbol).then((n) => live && setStory(n));
    return () => { live = false; };
  }, [id, symbol]);

  useEffect(() => {
    if (Platform.OS === 'web' && story) document.title = `${story.headline} | Know Your Stock`;
  }, [story]);

  // Related tickers: the stock this story came from, plus any the story names.
  const related = story ? [...new Set([...(symbol ? [symbol.toUpperCase()] : []), ...story.related])].slice(0, 6) : [];

  return (
    <View style={{ flex: 1 }}>
      <BackBar title="News" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
        {story === undefined && <ActivityIndicator color={c.accent} style={{ marginTop: 40 }} />}
        {story === null && (
          <View style={{ marginTop: 24, gap: 12 }}>
            <Text style={{ fontSize: 26, fontWeight: '800', color: c.ink }}>This story isn't available anymore</Text>
            <Body muted>News moves fast, and older stories drop off the list. Head back to see what's happening now.</Body>
          </View>
        )}
        {story && (
          <>
            <Text style={[s.small, { color: c.mute, marginTop: 8 }]}>
              {[story.source, story.time ? timeAgo(story.time) : ''].filter(Boolean).join(' · ')}
            </Text>
            <Text style={{ fontSize: 30, lineHeight: 36, fontWeight: '800', color: c.ink, letterSpacing: -0.4, marginTop: 6 }} accessibilityRole="header">
              {story.headline}
            </Text>

            {story.image ? (
              <Image
                source={{ uri: story.image }}
                accessibilityIgnoresInvertColors
                style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 12, marginTop: 16, backgroundColor: c.card }}
                resizeMode="cover"
              />
            ) : null}

            <Heading>The story in short</Heading>
            <Card>
              <Body>{story.summary || 'This source didn\'t include a summary for this story.'}</Body>
            </Card>

            {related.length > 0 && (
              <>
                <Heading>Stocks in this story</Heading>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {related.map((t) => (
                    <Pressable
                      key={t}
                      onPress={() => router.push({ pathname: '/stock/[symbol]', params: { symbol: t } })}
                      accessibilityRole="button"
                      style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
                    >
                      <Text style={[s.label, { color: c.ink }]}>{`${t} ›`}</Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={[s.small, { color: c.mute, marginTop: 8 }]}>Tap one to see what it is and how it's doing, explained at your level.</Text>
              </>
            )}

            <Heading>What this could mean for you</Heading>
            <Card>
              <Body>
                One headline rarely changes what a company is worth over the long run. Prices can jump or drop on news, then settle. If you
                own or are thinking about a stock in this story, look at the bigger picture on its page before deciding anything.
              </Body>
            </Card>

            <Pressable
              onPress={() => Linking.openURL(story.url)}
              accessibilityRole="link"
              style={{ marginTop: 24, minHeight: 44, justifyContent: 'center' }}
            >
              <Text style={[s.small, { color: c.mute }]}>
                Summary provided by {story.source || 'the publisher'}.{' '}
                <Text style={{ textDecorationLine: 'underline' }}>Original article</Text>
              </Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}
