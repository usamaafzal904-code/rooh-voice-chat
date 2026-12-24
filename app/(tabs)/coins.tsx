import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { formatCoins, VIP_LABEL } from '@/lib/format';
import { DEFAULT_ME } from '@/lib/seed';
import type { User } from '@/lib/types';

type DailyState = { lastClaimDate: string | null; streak: number };
const DAILY_REWARD = 9_000_000;
const QUESTS = [
  { id: 'room', title: 'Explore a voice room', detail: 'Demo quest reward', reward: 100_000 },
  { id: 'chat', title: 'Try the room chat', detail: 'Demo quest reward', reward: 200_000 },
  { id: 'profile', title: 'Personalize your profile', detail: 'Demo quest reward', reward: 300_000 },
];

function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function RewardsScreen() {
  const colors = useColors();
  const [me, setMe, meStatus] = usePersistentState<User>('me', DEFAULT_ME);
  const [daily, setDaily, dailyStatus] = usePersistentState<DailyState>('demo-daily-reward', { lastClaimDate: null, streak: 0 });
  const [claimed, setClaimed, questStatus] = usePersistentState<string[]>('demo-quest-claims', []);

  if (meStatus === 'loading' || dailyStatus === 'loading' || questStatus === 'loading') {
    return <Screen><ActivityIndicator color={colors.primary} style={styles.loader} /></Screen>;
  }

  const today = dateKey(new Date());
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = dateKey(yesterdayDate);
  const claimedToday = daily.lastClaimDate === today;
  const nextDay = daily.lastClaimDate === yesterday ? (daily.streak % 7) + 1 : 1;

  function claimDaily() {
    if (claimedToday) return;
    const nextStreak = daily.lastClaimDate === yesterday ? (daily.streak % 7) + 1 : 1;
    setMe((prev) => {
      const updated: User = { ...prev, coins: prev.coins + DAILY_REWARD };
      if (nextStreak === 3) {
        updated.vipTier = 'vip3';
        updated.vipUntil = new Date(Date.now() + 3 * 86400000).toISOString();
      }
      return updated;
    });
    setDaily({ lastClaimDate: today, streak: nextStreak });
  }

  function claimQuest(id: string, reward: number) {
    if (claimed.includes(id)) return;
    setMe((prev) => ({ ...prev, coins: prev.coins + reward }));
    setClaimed((prev) => [...prev, id]);
  }

  return (
    <Screen>
      <Card style={{ backgroundColor: colors.primary, borderColor: colors.primary }}>
        <Text style={styles.heroEyebrow}>ROOH VOICE CHAT · DEMO EDITION</Text>
        <Text style={styles.heroTitle}>Daily Rewards</Text>
        <Text style={styles.heroBalance}>{formatCoins(me.coins)} coins</Text>
        <Text style={styles.heroSub}>Demo balance · purchases disabled</Text>
      </Card>

      <Card>
        <View style={styles.headingRow}>
          <Ionicons name="gift" size={24} color={colors.primary} />
          <View style={styles.headingText}>
            <Text style={[styles.heading, { color: colors.text }]}>Daily sign-in reward</Text>
            <Text style={[styles.muted, { color: colors.muted }]}>Har din 12:00 AM ke baad claim karein</Text>
          </View>
        </View>
        <Text style={[styles.rewardAmount, { color: colors.primary }]}>+{formatCoins(DAILY_REWARD)} coins</Text>
        <Text style={[styles.muted, { color: colors.muted }]}>7-day cycle · Miss a day? Streak resets to Day 1.</Text>
        <View style={styles.days}>
          {Array.from({ length: 7 }, (_, i) => i + 1).map((day) => (
            <View key={day} style={[styles.day, { backgroundColor: (claimedToday ? day <= daily.streak : day < nextDay) ? colors.primary : colors.background, borderColor: colors.border }]}>
              <Text style={[styles.dayText, { color: (claimedToday ? day <= daily.streak : day < nextDay) ? '#FFFFFF' : colors.text }]}>D{day}</Text>
              {day === 3 ? <Text style={[styles.dayVip, { color: (claimedToday ? day <= daily.streak : day < nextDay) ? '#FFFFFF' : colors.gold }]}>VIP 3</Text> : null}
            </View>
          ))}
        </View>
        {nextDay === 3 && !claimedToday ? <Text style={[styles.vipNote, { color: colors.gold }]}>Day 3 bonus: VIP 3 for 3 days!</Text> : null}
        <Button title={claimedToday ? 'Aaj ka reward claim ho chuka ✓' : `Claim Day ${nextDay} reward`} disabled={claimedToday} onPress={claimDaily} />
      </Card>

      <Card>
        <View style={styles.headingRow}>
          <Ionicons name="trophy" size={23} color={colors.gold} />
          <View style={styles.headingText}>
            <Text style={[styles.heading, { color: colors.text }]}>Quests</Text>
            <Text style={[styles.muted, { color: colors.muted }]}>Demo quest rewards — one claim each</Text>
          </View>
        </View>
        {QUESTS.map((quest) => {
          const done = claimed.includes(quest.id);
          return (
            <View key={quest.id} style={[styles.quest, { borderTopColor: colors.border }]}>
              <View style={styles.questInfo}>
                <Text style={[styles.questTitle, { color: colors.text }]}>{quest.title}</Text>
                <Text style={[styles.muted, { color: colors.muted }]}>{quest.detail} · +{formatCoins(quest.reward)}</Text>
              </View>
              <Button title={done ? 'Claimed ✓' : 'Claim'} disabled={done} variant={done ? 'secondary' : 'primary'} onPress={() => claimQuest(quest.id, quest.reward)} />
            </View>
          );
        })}
      </Card>

      <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
        <View style={styles.headingRow}>
          <Ionicons name="diamond" size={23} color={colors.gold} />
          <View style={styles.headingText}>
            <Text style={[styles.heading, { color: colors.text }]}>VIP 3 Demo</Text>
            <Text style={[styles.muted, { color: colors.muted }]}>Day 3 par automatic activation · 3 days validity</Text>
          </View>
        </View>
        <Text style={[styles.muted, { color: colors.text }]}>Coin purchasing aur payment gateway is demo build mein band hain.</Text>
        <Text style={[styles.muted, { color: colors.muted }]}>Current tier: {VIP_LABEL[me.vipTier]}</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: spacing.xl },
  heroEyebrow: { color: '#FFE4EF', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  heroBalance: { color: '#FFFFFF', fontSize: 29, fontWeight: '900', marginTop: spacing.sm },
  heroSub: { color: '#FFE4EF', fontSize: 12 },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headingText: { flex: 1, gap: 3 },
  heading: { fontSize: 17, fontWeight: '800' },
  muted: { fontSize: 12 },
  rewardAmount: { fontSize: 25, fontWeight: '900', marginTop: spacing.md },
  days: { flexDirection: 'row', justifyContent: 'space-between', gap: 5, marginVertical: spacing.md },
  day: { flex: 1, minHeight: 49, borderWidth: 1, borderRadius: 9, alignItems: 'center', justifyContent: 'center', gap: 1 },
  dayText: { fontSize: 12, fontWeight: '800' },
  dayVip: { fontSize: 8, fontWeight: '900' },
  vipNote: { fontSize: 13, fontWeight: '800', marginBottom: spacing.sm },
  quest: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm, marginTop: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  questInfo: { flex: 1, gap: 3 },
  questTitle: { fontSize: 14, fontWeight: '700' },
});
