import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RoomCard } from '@/components/room-card';
import { Button, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { api, type Room } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { CATEGORIES } from '@/lib/seed';
import { formatCoins } from '@/lib/store';

export default function PartyScreen() {
  const colors = useColors();
  const router = useRouter();
  const { user, refresh } = useAuth();
  const [category, setCategory] = useState('Popular');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Popular');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ rooms: Room[] }>('/api/rooms');
      setRooms(res.rooms);
      setError(null);
    } catch (e: any) {
      setError(e?.message || 'Rooms load nahi hue');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      refresh();
    }, [load, refresh]),
  );

  const shown = category === 'Popular' ? rooms : rooms.filter((r) => r.category === category);

  async function createRoom() {
    if (newTitle.trim().length < 2) {
      setCreateError('Room ka naam likhein.');
      return;
    }
    setCreateError(null);
    setCreating(true);
    try {
      const res = await api.post<{ room: Room }>('/api/rooms', {
        title: newTitle.trim(),
        category: newCategory,
      });
      setCreateOpen(false);
      setNewTitle('');
      await load();
      router.push(`/room/${res.room.id}`);
    } catch (e: any) {
      setCreateError(e?.message || 'Room nahi ban saka');
    } finally {
      setCreating(false);
    }
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
      <FlatList
        data={shown}
        keyExtractor={(r) => r.id}
        numColumns={2}
        columnWrapperStyle={styles.col}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.topBar}>
              <View>
                <Text style={[styles.brand, { color: colors.primary }]}>Rooh Voice Chat</Text>
                <Text style={[styles.hello, { color: colors.muted }]}>Hi, {user?.name ?? 'Rooh User'}</Text>
              </View>
              <View style={styles.topRight}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Invite friends"
                  onPress={() => router.push('/invite')}
                  style={[styles.iconPill, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Ionicons name="person-add" size={16} color={colors.primary} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open coins"
                  onPress={() => router.push('/(tabs)/coins')}
                  style={[styles.coinPill, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Ionicons name="cash" size={14} color={colors.primary} />
                  <Text style={[styles.coinText, { color: colors.text }]}>
                    {formatCoins(user?.coins ?? 0)}
                  </Text>
                </Pressable>
              </View>
            </View>

            <LinearGradient
              colors={['#5B2A86', '#2A1240']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.banner}>
              <View style={{ flex: 1 }}>
                <Text style={styles.bannerTitle}>Rooh Coins — agent se lein</Text>
                <Text style={styles.bannerSub}>
                  Koi online payment nahi. Agent ko payment bhejein, coins foran add.
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/(tabs)/coins')}
                style={[styles.bannerBtn, { backgroundColor: colors.primary }]}>
                <Text style={[styles.bannerBtnText, { color: colors.onPrimary }]}>Buy</Text>
              </Pressable>
            </LinearGradient>

            <Pressable
              accessibilityRole="button"
              onPress={() => setCreateOpen(true)}
              style={[styles.createBtn, { backgroundColor: colors.card, borderColor: colors.primary }]}>
              <Ionicons name="add-circle" size={20} color={colors.primary} />
              <Text style={[styles.createText, { color: colors.text }]}>Naya voice room banayein</Text>
            </Pressable>

            <View style={styles.catRow}>
              {CATEGORIES.map((c) => {
                const active = c === category;
                return (
                  <Pressable
                    key={c}
                    accessibilityRole="button"
                    onPress={() => setCategory(c)}
                    style={[
                      styles.cat,
                      {
                        backgroundColor: active ? colors.primary : colors.card,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}>
                    <Text style={[styles.catText, { color: active ? colors.onPrimary : colors.muted }]}>
                      {c}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
          ) : (
            <View style={styles.empty}>
              <Ionicons name="mic-off-outline" size={40} color={colors.muted} />
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                {error ?? 'Is category mein abhi koi room nahi.'}
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <RoomCard room={item} onPress={() => router.push(`/room/${item.id}`)} />
        )}
      />

      <Modal visible={createOpen} transparent animationType="fade" onRequestClose={() => setCreateOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Naya voice room</Text>
            <TextField
              label="Room ka naam"
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="e.g. Late night chill"
              error={createError}
            />
            <Text style={[styles.modalLabel, { color: colors.text }]}>Category</Text>
            <View style={styles.catRow}>
              {CATEGORIES.map((c) => {
                const active = c === newCategory;
                return (
                  <Pressable
                    key={c}
                    onPress={() => setNewCategory(c)}
                    style={[
                      styles.cat,
                      {
                        backgroundColor: active ? colors.primary : colors.cardAlt,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}>
                    <Text style={[styles.catText, { color: active ? colors.onPrimary : colors.muted }]}>
                      {c}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Button title={creating ? 'Ban raha hai…' : 'Room banayein'} onPress={createRoom} disabled={creating} />
            <Button title="Cancel" variant="ghost" onPress={() => setCreateOpen(false)} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  col: { gap: spacing.md },
  header: { gap: spacing.md, marginBottom: spacing.xs },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontSize: 20, fontWeight: '800' },
  hello: { fontSize: 12, marginTop: 2 },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconPill: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  coinText: { fontSize: 13, fontWeight: '700' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
  },
  bannerTitle: { color: '#fff', fontSize: 15, fontWeight: '800' },
  bannerSub: { color: 'rgba(255,255,255,0.75)', fontSize: 12, marginTop: 4, lineHeight: 17 },
  bannerBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: radius.pill },
  bannerBtnText: { fontWeight: '800', fontSize: 13 },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  createText: { fontSize: 14, fontWeight: '700' },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  cat: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  catText: { fontSize: 12, fontWeight: '700' },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  emptyText: { fontSize: 14, textAlign: 'center' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: spacing.md, gap: spacing.sm },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  modalLabel: { fontSize: 14, fontWeight: '600' },
});
