import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card, ConfirmDialog, EmptyState, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { usePersistentState } from '@/hooks/use-persistent-state';
import { formatCoins, uid, VIP_LABEL } from '@/lib/format';
import { DEFAULT_ME, SEED_ROOMS, SEED_USERS } from '@/lib/seed';
import { VIP_TIERS, type Room, type Tx, type User, type VipTier } from '@/lib/types';

const TIERS: VipTier[] = VIP_TIERS;
type Tab = 'users' | 'rooms' | 'settings';

export default function AdminScreen() {
  const colors = useColors();
  const [pin, setPin] = usePersistentState<string>('adminPin', '1234');
  const [entered, setEntered] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('users');

  const [users, setUsers, usersStatus] = usePersistentState<User[]>('users', SEED_USERS);
  const [rooms, setRooms, roomsStatus] = usePersistentState<Room[]>('rooms', SEED_ROOMS);
  const [, setTxs] = usePersistentState<Tx[]>('transactions', []);
  const [me, setMe] = usePersistentState<User>('me', DEFAULT_ME);

  const [newRoom, setNewRoom] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [newPin, setNewPin] = useState('');
  const [resetOpen, setResetOpen] = useState(false);

  function unlock() {
    if (entered === pin) {
      setUnlocked(true);
      setPinError(null);
      setEntered('');
    } else {
      setPinError('Ghalat PIN. Dobara try karein.');
    }
  }

  function giveCoins(user: User, amount: number) {
    if (user.id === 'me') {
      setMe((prev) => ({ ...prev, coins: Math.max(0, prev.coins + amount) }));
    } else {
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, coins: Math.max(0, u.coins + amount) } : u)),
      );
    }
    setTxs((prev) => [
      {
        id: uid('tx'),
        userName: user.name,
        amount,
        kind: 'admin',
        note: 'Admin ne coins diye',
        at: new Date().toISOString(),
      },
      ...prev,
    ]);
  }

  function setTier(user: User, tier: VipTier) {
    const until = tier === 'none' ? null : new Date(Date.now() + 30 * 86400000).toISOString();
    if (user.id === 'me') {
      setMe((prev) => ({ ...prev, vipTier: tier, vipUntil: until }));
    } else {
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, vipTier: tier, vipUntil: until } : u)));
    }
  }

  function addRoom() {
    const name = newRoom.trim();
    if (name.length < 2) return;
    setRooms((prev) => [
      {
        id: uid('room'),
        name,
        topic: newTopic.trim() || 'Naya room',
        hostName: me.name,
        listeners: 0,
        vipOnly: false,
        coinPerMin: 0,
        isLive: true,
        target: 5_000_000,
        targetProgress: 0,
        targetReward: 500_000,
        roomNo: String(10000000 + Math.floor(Math.random() * 89999999)),
        micCount: 8,
        mode: 'friends',
        theme: 'default',
      },
      ...prev,
    ]);
    setNewRoom('');
    setNewTopic('');
  }

  function toggleLive(room: Room) {
    setRooms((prev) => prev.map((r) => (r.id === room.id ? { ...r, isLive: !r.isLive } : r)));
  }

  function deleteRoom(room: Room) {
    setRooms((prev) => prev.filter((r) => r.id !== room.id));
  }

  function savePin() {
    const clean = newPin.trim();
    if (clean.length < 4) return;
    setPin(clean);
    setNewPin('');
  }

  function resetAll() {
    setUsers(SEED_USERS);
    setRooms(SEED_ROOMS);
    setTxs([]);
    setMe(DEFAULT_ME);
    setResetOpen(false);
  }

  if (!unlocked) {
    return (
      <Screen>
        <Card style={{ gap: spacing.md }}>
          <View style={styles.lockRow}>
            <Ionicons name="lock-closed" size={22} color={colors.primary} />
            <Text style={[styles.lockTitle, { color: colors.text }]}>Admin Panel</Text>
          </View>
          <Text style={[styles.lockSub, { color: colors.muted }]}>
            Sirf aap ke paas authority hai. PIN daal kar andar aayein. (Default PIN: 1234 —
            andar ja kar badal lein.)
          </Text>
          <TextField
            label="Admin PIN"
            value={entered}
            onChangeText={setEntered}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={8}
            error={pinError}
            onSubmitEditing={unlock}
          />
          <Button title="Unlock" icon="lock-open-outline" onPress={unlock} />
        </Card>
      </Screen>
    );
  }

  if (usersStatus === 'loading' || roomsStatus === 'loading') {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      </Screen>
    );
  }

  return (
    <Screen scroll={false}>
      <View style={styles.tabs}>
        {(['users', 'rooms', 'settings'] as Tab[]).map((t) => (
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
              {t === 'users' ? 'Users' : t === 'rooms' ? 'Rooms' : 'Settings'}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {tab === 'users' ? (
          <>
            <Text style={[styles.hint, { color: colors.muted }]}>
              Coins dein ya VIP tier set karein. Sab kuch is phone par save hota hai.
            </Text>
            {[me, ...users].map((user) => (
              <Card key={user.id} style={{ gap: spacing.sm }}>
                <View style={styles.userTop}>
                  <Text style={styles.userEmoji}>{user.emoji}</Text>
                  <View style={styles.userText}>
                    <Text style={[styles.userName, { color: colors.text }]}>
                      {user.name}
                      {user.id === 'me' ? ' (aap)' : ''}
                    </Text>
                    <Text style={[styles.userMeta, { color: colors.muted }]}>
                      {formatCoins(user.coins)} coins · {VIP_LABEL[user.vipTier]}
                    </Text>
                  </View>
                </View>
                <View style={styles.btnRow}>
                  <View style={styles.btnCell}>
                    <Button title="+100" variant="secondary" onPress={() => giveCoins(user, 100)} />
                  </View>
                  <View style={styles.btnCell}>
                    <Button title="+500" variant="secondary" onPress={() => giveCoins(user, 500)} />
                  </View>
                  <View style={styles.btnCell}>
                    <Button title="−100" variant="secondary" onPress={() => giveCoins(user, -100)} />
                  </View>
                </View>
                <View style={styles.tierRow}>
                  {TIERS.map((tier) => (
                    <Pressable
                      key={tier}
                      onPress={() => setTier(user, tier)}
                      style={[
                        styles.tier,
                        {
                          backgroundColor:
                            user.vipTier === tier ? colors.primarySoft : 'transparent',
                          borderColor: user.vipTier === tier ? colors.primary : colors.border,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.tierText,
                          { color: user.vipTier === tier ? colors.primary : colors.muted },
                        ]}>
                        {VIP_LABEL[tier]}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </Card>
            ))}
            {users.length === 0 ? (
              <EmptyState icon="people-outline" title="Koi user nahi" />
            ) : null}
          </>
        ) : null}

        {tab === 'rooms' ? (
          <>
            <Card style={{ gap: spacing.sm }}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Naya room</Text>
              <TextField label="Room ka naam" value={newRoom} onChangeText={setNewRoom} />
              <TextField label="Topic" value={newTopic} onChangeText={setNewTopic} />
              <Button title="Room banayein" icon="add" onPress={addRoom} />
            </Card>
            {rooms.map((room) => (
              <Card key={room.id} style={{ gap: spacing.sm }}>
                <View style={styles.userTop}>
                  <View style={styles.userText}>
                    <Text style={[styles.userName, { color: colors.text }]}>{room.name}</Text>
                    <Text style={[styles.userMeta, { color: colors.muted }]}>
                      {room.hostName} · {room.listeners} listeners ·{' '}
                      {room.isLive ? 'LIVE' : 'OFF'}
                    </Text>
                  </View>
                </View>
                <View style={styles.btnRow}>
                  <View style={styles.btnCell}>
                    <Button
                      title={room.isLive ? 'Band karein' : 'Live karein'}
                      variant="secondary"
                      onPress={() => toggleLive(room)}
                    />
                  </View>
                  <View style={styles.btnCell}>
                    <Button title="Delete" variant="danger" onPress={() => deleteRoom(room)} />
                  </View>
                </View>
              </Card>
            ))}
          </>
        ) : null}

        {tab === 'settings' ? (
          <>
            <Card style={{ gap: spacing.sm }}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Admin PIN badlein</Text>
              <TextField
                label="Naya PIN (4+ digits)"
                value={newPin}
                onChangeText={setNewPin}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={8}
              />
              <Button title="PIN save karein" onPress={savePin} disabled={newPin.trim().length < 4} />
            </Card>
            <Card style={{ gap: spacing.sm }}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Data reset</Text>
              <Text style={[styles.hint, { color: colors.muted }]}>
                Users, rooms, transactions aur profile wapas default par chale jayenge. Ye undo
                nahi hota.
              </Text>
              <Button title="Sab reset karein" variant="danger" onPress={() => setResetOpen(true)} />
            </Card>
          </>
        ) : null}
      </ScrollView>

      <ConfirmDialog
        visible={resetOpen}
        title="Sab data reset karein?"
        message="Ye action undo nahi ho sakta."
        confirmTitle="Reset"
        cancelTitle="Cancel"
        destructive
        onConfirm={resetAll}
        onCancel={() => setResetOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: spacing.xl },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  lockTitle: { fontSize: 19, fontWeight: '800' },
  lockSub: { fontSize: 13, lineHeight: 19 },
  tabs: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, paddingBottom: 0 },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
  },
  tabText: { fontSize: 13, fontWeight: '700' },
  body: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  hint: { fontSize: 12, lineHeight: 18 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  userTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  userEmoji: { fontSize: 26 },
  userText: { flex: 1, gap: 2 },
  userName: { fontSize: 16, fontWeight: '700' },
  userMeta: { fontSize: 12 },
  btnRow: { flexDirection: 'row', gap: spacing.sm },
  btnCell: { flex: 1 },
  tierRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  tier: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 },
  tierText: { fontSize: 11, fontWeight: '700' },
});