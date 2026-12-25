import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { formatCoins, uid } from '@/lib/format';
import { DEFAULT_ME, GAMES, PROGRESS_TASKS, TASKS } from '@/lib/seed';
import type { Tx, User } from '@/lib/types';

type Tab = 'tasks' | 'games';
type Group = 'personal' | 'owner';

export default function TasksScreen() {
  const colors = useColors();
  const [me, setMe, meStatus] = usePersistentState<User>('me', DEFAULT_ME);
  const [done, setDone, doneStatus] = usePersistentState<string[]>('task-claims', []);
  const [progress, setProgress] = usePersistentState<Record<string, number>>('task-progress', {});
  const [, setTxs] = usePersistentState<Tx[]>('transactions', []);
  const [tab, setTab] = useState<Tab>('tasks');
  const [group, setGroup] = useState<Group>('personal');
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

  function bump(id: string) {
    setProgress((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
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

  const list = PROGRESS_TASKS.filter((t) => t.group === group);

  return (
    <Screen>
      <View style={styles.topRow}>
        <Text style={[styles.title, { color: colors.text }]}>Tasks & Games</Text>
        <View style={styles.balance}>
          <Ionicons name="cash" size={14} color={colors.gold} />
          <Text style={[styles.balanceText, { color: colors.gold }]}>{formatCoins(me.coins)}</Text>
        </View>
      </View>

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

      {tab === 'tasks' ? (
        <>
          <View style={styles.tabs}>
            {(['personal', 'owner'] as Group[]).map((g) => (
              <Pressable
                key={g}
                onPress={() => setGroup(g)}
                style={[
                  styles.tab,
                  {
                    backgroundColor: group === g ? colors.primarySoft : colors.card,
                    borderColor: group === g ? colors.primary : colors.border,
                  },
                ]}>
                <Text style={[styles.tabText, { color: group === g ? colors.primary : colors.muted }]}>
                  {g === 'personal' ? 'Personal tasks' : 'Roomowner tasks'}
                </Text>
              </Pressable>
            ))}
          </View>

          {list.map((task) => {
            const cur = Math.min(task.target, progress[task.id] ?? 0);
            const complete = cur >= task.target;
            const claimed = done.includes(task.id);
            return (
              <Card key={task.id}>
                <View style={styles.row}>
                  <Text style={styles.emoji}>{task.emoji}</Text>
                  <View style={styles.info}>
                    <Text style={[styles.taskTitle, { color: colors.text }]}>{task.title}</Text>
                    <Text style={[styles.sub, { color: colors.muted }]}>
                      {cur}/{task.target}
                    </Text>
                    <Text style={[styles.reward, { color: colors.gold }]}>+{formatCoins(task.reward)}</Text>
                  </View>
                  {claimed ? (
                    <Text style={[styles.doneText, { color: colors.muted }]}>Done ✓</Text>
                  ) : complete ? (
                    <Button title="Receive" onPress={() => claimTask(task.id, task.reward, task.title)} />
                  ) : (
                    <Button title="+1" variant="secondary" onPress={() => bump(task.id)} />
                  )}
                </View>
              </Card>
            );
          })}

          <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick tasks</Text>
          {TASKS.map((task) => {
            const claimed = done.includes(task.id);
            return (
              <Card key={task.id}>
                <View style={styles.row}>
                  <Text style={styles.emoji}>{task.emoji}</Text>
                  <View style={styles.info}>
                    <Text style={[styles.taskTitle, { color: colors.text }]}>{task.title}</Text>
                    <Text style={[styles.sub, { color: colors.muted }]}>{task.detail}</Text>
                    <Text style={[styles.reward, { color: colors.gold }]}>+{formatCoins(task.reward)} coins</Text>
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
          })}
        </>
      ) : (
        GAMES.map((game) => (
          <Card key={game.id}>
            <View style={styles.row}>
              <Text style={styles.emoji}>{game.emoji}</Text>
              <View style={styles.info}>
                <Text style={[styles.taskTitle, { color: colors.text }]}>{game.name}</Text>
                <Text style={[styles.sub, { color: colors.muted }]}>{game.desc}</Text>
                <Text style={[styles.reward, { color: colors.gold }]}>
                  Jeet: {formatCoins(game.entry * game.multiplier)} coins
                </Text>
              </View>
              <Button title="Khelein" icon="play" onPress={() => playGame(game.id, game.entry, game.multiplier, game.name)} />
            </View>
          </Card>
        ))
      )}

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
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 22, fontWeight: '900' },
  balance: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  balanceText: { fontSize: 14, fontWeight: '900' },
  tabs: { flexDirection: 'row', gap: spacing.sm },
  tab: { flex: 1, paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center' },
  tabText: { fontSize: 12, fontWeight: '700' },
  message: { fontSize: 13, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  emoji: { fontSize: 24 },
  info: { flex: 1, gap: 2 },
  taskTitle: { fontSize: 14, fontWeight: '700' },
  sub: { fontSize: 12, lineHeight: 17 },
  reward: { fontSize: 12, fontWeight: '800' },
  doneText: { fontSize: 12, fontWeight: '700' },
  sectionTitle: { fontSize: 15, fontWeight: '800', marginTop: spacing.sm },
});
