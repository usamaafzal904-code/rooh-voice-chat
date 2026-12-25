import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import {
  applyDailyLogin,
  DAILY_REWARD,
  dateKey,
  DAY3_VIP_DAYS,
  nextStreakDay,
  normalizeVip,
  STREAK_CYCLE,
  type DailyState,
} from '@/lib/demo';
import { formatCoins, VIP_LABEL } from '@/lib/format';
import { DEFAULT_ME } from '@/lib/seed';
import type { User } from '@/lib/types';

const QUESTS = [
  { id: 'room', title: 'Explore a voice room', detail: 'Demo quest reward', reward: 100_000 },
  { id: 'chat', title: 'Try the room chat', detail: 'Demo quest reward', reward: 200_000 },
  { id: 'profile', title: 'Personalize your profile', detail: 'Demo quest reward', reward: 300_000 },
];

export default function RewardsScreen() {
  const colors = useColors();
  const [me, setMe, meStatus] = usePersistentState<User>('me', DEFAULT_ME);
  const [daily, setDaily, dailyStatus] = usePersistentState<DailyState>('demo-daily-reward', {
    lastClaimDate: null,
    streak: 0,
  });
  const [claimed, setClaimed, questStatus] = usePersistentState<string[]>('demo-quest-claims', []);
  const autoClaimed = useRef(false);

  const loading = meStatus === 'loading' || dailyStatus === 'loading' || questStatus === 'loading';

  // Daily login: the reward is granted automatically the first time the app is
  // opened on a new day — no button press needed.
  useEffect(() => {
    if (loading || autoClaimed.current) return;
    autoClaimed.current = true;
    const now = new Date();
    const result = applyDailyLogin(normalizeVip(me, now), daily, now);
    if (result.granted) {
      setMe(result.user);
      setDaily(result.daily);
    }
  }, [loading, me, daily, setMe, setDaily]);

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      </Screen>
    );
  }

  const now = new Date();
  const day = nextStreakDay(daily, now);
  const claimedToday = daily.lastClaimDate === dateKey(now);
  const activeVip = me.vipTier !== 'none' && !!me.vipUntil && new Date(me.vipUntil).getTime() > now.getTime();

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
            <Text style={[styles.heading, { color: colors.text }]}>Daily login reward</Text>
            <Text style={[styles.muted, { color: colors.muted }]}>
              App kholte hi rozana automatic milta hai
            </Text>
          </View>
        </View>
        <Text style={[styles.rewardAmount, { color: colors.primary }]}>
          +{formatCoins(DAILY_REWARD)} coins
        </Text>
        <Text style={[styles.muted, { color: colors.muted }]}>
          {STREAK_CYCLE}-day cycle · Miss a day? Streak resets to Day 1.
        </Text>
        <View style={styles.days}>
          {Array.from({ length: STREAK_CYCLE }, (_, i) => i + 1).map((d) => {
            const done = claimedToday ? d <= daily.streak : d < day;
            return (
              <View
                key={d}
                style={[
                  styles.day,
                  {
                    backgroundColor: done ? colors.primary : colors.background,
                    borderColor: colors.border,
                  },
                ]}>
                <Text style={[styles.dayText, { color: done ? '#FFFFFF' : colors.text }]}>
                  D{d}
                </Text>
                {d === 3 ? (
                  <Text style={[styles.dayVip, { color: done ? '#FFFFFF' : colors.gold }]}>
                    VIP 3
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>
        <Text style={[styles.vipNote, { color: colors.gold }]}>
          Day 3 bonus: 9,000,000 coins + VIP 3 ({DAY3_VIP_DAYS} days)
        </Text>
        <Text style={[styles.muted, { color: colors.muted }]}>
          {claimedToday
            ? `Aaj ka reward mil chuka hai · Day ${daily.streak}`
            : `Agla reward: Day ${day}`}
        </Text>
      </Card>

      <Card>
        <View style={styles.headingRow}>
          <Ionicons name="trophy" size={23} color={colors.gold} />
          <View style={styles.headingText}>
            <Text style={[styles.heading, { color: colors.text }]}>Quests</Text>
            <Text style={[styles.muted, { color: colors.muted }]}>
              Demo quest rewards — one claim each
            </Text>
          </View>
        </View>
        {QUESTS.map((quest) => {
          const done = claimed.includes(quest.id);
          return (
            <View key={quest.id} style={[styles.quest, { borderTopColor: colors.border }]}>
              <View style={styles.questInfo}>
                <Text style={[styles.questTitle, { color: colors.text }]}>{quest.title}</Text>
                <Text style={[styles.muted, { color: colors.muted }]}>
                  {quest.detail} · +{formatCoins(quest.reward)}
                </Text>
              </View>
              <Button
                title={done ? 'Claimed ✓' : 'Claim'}
                disabled={done}
                variant={done ? 'secondary' : 'primary'}
                onPress={() => claimQuest(quest.id, quest.reward)}
              />
            </View>
          );
        })}
      </Card>

      <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
        <View style={styles.headingRow}>
          <Ionicons name="diamond" size={23} color={colors.gold} />
          <View style={styles.headingText}>
            <Text style={[styles.heading, { color: colors.text }]}>VIP Demo</Text>
            <Text style={[styles.muted, { color: colors.muted }]}>
              Day 3 par automatic VIP 3 · VIP 1 se VIP 7 tak ladder
            </Text>
          </View>
        </View>
        <Text style={[styles.muted, { color: colors.text }]}>
          Coin purchasing aur payment gateway is demo build mein band hain.
        </Text>
        <Text style={[styles.muted, { color: colors.muted }]}>
          Current tier: {VIP_LABEL[me.vipTier]}
          {activeVip ? ' (active)' : ''}
        </Text>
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
