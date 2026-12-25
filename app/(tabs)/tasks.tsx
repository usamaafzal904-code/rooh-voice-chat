import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { formatCoins, uid } from '@/lib/format';
import { DEFAULT_ME, GAMES, TASKS } from '@/lib/seed';
import type { Tx, User } from '@/lib/types';

type Tab = 'tasks' | 'games';

export default function TasksScreen() {
  const colors = useColors();
  const [me, setMe, meStatus] = usePersistentState<User>('me', DEFAULT_ME);
  const [done, setDone, doneStatus] = usePersistentState<string[]>('task-claims', []);
  const [, setTxs] = usePersistentState<Tx[]>('transactions', []);
  const [tab, setTab] = useState<Tab>('tasks');
  const [message, setMessage] = useState<string | null>(null);

  if (meStatus === 'loading' || doneStatus === 'loading') {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      </Screen>
    );
  }

  function claimTask(id: string, reward: number, title: string) {
    if (done.includes(id)) return;
    setMe((prev) => ({ ...prev, coins: prev.coins + reward }));
    setDone((prev) => [...prev, id]);
    setTxs((prev) => [
      { id: uid('tx'), userName: me.name, amount: reward, kind: 'task', note: `Task: ${title}`, at: new Date().toISOString() },
      ...prev,
    ]);
    setMessage(`+${formatCoins(reward)} coins mile — ${title}`);
  }

  function playGame(id: string, entry: number, multiplier: number, name: string) {
    if (me.coins < entry) {
      setMessage(`Coins kam hain. ${name} ke liye ${formatCoins(entry)} coins chahiye.`);
      return;
    }
    const win = entry * multiplier;
    setMe((prev) => ({ ...prev, coins: prev.coins - entry + win }));
    setTxs((prev) => [
      { id: uid('tx'), userName: me.name, amount: win - entry, kind: 'game', note: `Game: ${name}`, at: new Date().toISOString() },
      ...prev,
    ]);
    setMessage(`${name}: entry ${formatCoins(entry)} → jeet ${formatCoins(win)} coins!`);
  }

  return (
    <Screen>
      <Card style={{ backgroundColor: colors.primary, borderColor: colors.primary }}>
        <Text style={styles.heroEyebrow}>ROOH PARTY · TASKS & GAMES</Text>
        <Text style={styles.heroBalance}>{formatCoins(me.coins)} coins</Text>
        <Text style={styles.heroSub}>Tasks poore karein, games khelein, coins barhayein</Text>
      </Card>

      <View style={styles.tabs}>
        {(['tasks', 'games'] as Tab[]).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[
              styles.tab,
              {
                backgroundColor: tab === t ? colors.primary : colors.card,
                borderColor: tab === t ? colors.primary : colors.border,
              },
            ]}>
            <Text style={[styles.tabText, { color: tab === t ? '#FFFFFF' : colors.muted }]}>
              {t === 'tasks' ? 'Tasks' : 'Games'}
            </Text>
          </Pressable>
        ))}
      </View>

      {message ? (
        <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
          <Text style={[styles.message, { color: colors.text }]}>{message}</Text>
        </Card>
      ) : null}

      {tab === 'tasks'
        ? TASKS.map((task) => {
            const claimed = done.includes(task.id);
            return (
              <Card key={task.id}>
                <View style={styles.row}>
                  <Text style={styles.emoji}>{task.emoji}</Text>
                  <View style={styles.info}>
                    <Text style={[styles.title, { color: colors.text }]}>{task.title}</Text>
                    <Text style={[styles.sub, { color: colors.muted }]}>{task.detail}</Text>
                    <Text style={[styles.reward, { color: colors.gold }]}>
                      +{formatCoins(task.reward)} coins
                    </Text>
                  </View>
                  <Button
                    title={claimed ? 'Done ✓' : 'Claim'}
                    variant={claimed ? 'secondary' : 'primary'}
                    disabled={claimed}
                    onPress={() => claimTask(task.id, task.reward, task.title)}
                  />
                </View>
              </Card>
            );
          })
        : GAMES.map((game) => (
            <Card key={game.id}>
              <View style={styles.row}>
                <Text style={styles.emoji}>{game.emoji}</Text>
                <View style={styles.info}>
                  <Text style={[styles.title, { color: colors.text }]}>{game.name}</Text>
                  <Text style={[styles.sub, { color: colors.muted }]}>{game.desc}</Text>
                  <Text style={[styles.reward, { color: colors.gold }]}>
                    Jeet: {formatCoins(game.entry * game.multiplier)} coins
                  </Text>
                </View>
                <Button
                  title="Khelein"
                  icon="play"
                  onPress={() => playGame(game.id, game.entry, game.multiplier, game.name)}
                />
              </View>
            </Card>
          ))}

      <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
        <View style={styles.row}>
          <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
          <Text style={[styles.sub, { color: colors.text, flex: 1 }]}>
            Purchasing is demo build mein band hai — coins sirf daily login, tasks aur games se milte hain.
          </Text>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: spacing.xl },
  heroEyebrow: { color: '#FFE4EF', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  heroBalance: { color: '#FFFFFF', fontSize: 28, fontWeight: '900' },
  heroSub: { color: '#FFE4EF', fontSize: 12 },
  tabs: { flexDirection: 'row', gap: spacing.sm },
  tab: { flex: 1, paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center' },
  tabText: { fontSize: 13, fontWeight: '700' },
  message: { fontSize: 13, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  emoji: { fontSize: 26 },
  info: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: '700' },
  sub: { fontSize: 12, lineHeight: 17 },
  reward: { fontSize: 12, fontWeight: '800' },
});
