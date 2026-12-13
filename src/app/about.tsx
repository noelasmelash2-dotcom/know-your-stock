import { BackBar } from '@/components/BackBar';
import { Stack } from 'expo-router';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Body, Card, Heading, s } from '@/components/ui';
import { useColors } from '@/lib/theme';

const SOURCES = [
  { name: 'Finnhub', what: 'Prices, company profiles, key ratios, analyst ratings, earnings and news.', url: 'https://finnhub.io' },
  { name: 'Wikipedia', what: 'Short company descriptions, shared under CC BY-SA.', url: 'https://en.wikipedia.org' },
];

export default function About() {
  const c = useColors();
  return (
    <View style={{ flex: 1 }}>
    <BackBar title="About" />
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48, maxWidth: 760, width: '100%', alignSelf: 'center' }}>
      <Stack.Screen options={{ title: 'About' }} />
      <Text style={{ fontSize: 32, lineHeight: 36, fontWeight: '800', color: c.ink, letterSpacing: -0.5 }}>About Know Your Stock</Text>
      <Body muted>A free tool that explains any listed stock in plain English, at the depth you choose.</Body>

      <Heading>Not financial advice</Heading>
      <Card>
        <Body>
          Everything here is for learning. Nothing on this site tells you to buy or sell anything, and it does not know your goals, your timeline or
          how much risk you can take. Numbers can be delayed or wrong. Check the company's own filings, and think about talking to a licensed
          financial adviser before you invest money you can't afford to lose.
        </Body>
      </Card>

      <Heading>How the explanations work</Heading>
      <Card>
        <Body>
          Explanations are written by simple rules from the latest numbers. For example, a profit margin above 15% is marked "Strong", and debt more
          than twice the shareholders' equity is marked "Watch". These rules are rough guides, and what counts as normal differs a lot between
          industries.
        </Body>
      </Card>

      <Heading>Where the data comes from</Heading>
      <Card>
        {SOURCES.map((x) => (
          <Pressable key={x.name} onPress={() => Linking.openURL(x.url)} accessibilityRole="link" style={{ paddingVertical: 8 }}>
            <Text style={[s.label, { color: c.ink, textDecorationLine: 'underline' }]}>{x.name}</Text>
            <Text style={[s.small, { color: c.mute }]}>{x.what}</Text>
          </Pressable>
        ))}
      </Card>
    </ScrollView>
    </View>
  );
}
