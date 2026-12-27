import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card, ConfirmDialog } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { useStore } from '@/lib/store';

export default function SettingsScreen() {
  const colors = useColors();
  const router = useRouter();
  const { profile, signOut } = useStore();
  const [confirm, setConfirm] = useState(false);

  return (
    <Screen>
      <Card>
        <Text style={[styles.label, { color: colors.muted }]}>Account</Text>
        <Text style={[styles.value, { color: colors.text }]}>
          {profile.phone || profile.email || '—'}
        </Text>
        <Text style={{ color: colors.muted, fontSize: 12 }}>
          {profile.phone ? 'Phone verified' : profile.email ? 'Email verified' : 'Not verified'}
        </Text>
      </Card>

      <Card>
        <Text style={[styles.label, { color: colors.muted }]}>App</Text>
        <Text style={[styles.value, { color: colors.text }]}>Rooh Voice Chat 1.1.0</Text>
        <Text style={{ color: colors.muted, fontSize: 12 }}>
          Coins are sold offline by Rooh Coins Agents. There is no online payment inside the app.
        </Text>
      </Card>

      <Button title="Sign out" variant="danger" icon="log-out-outline" onPress={() => setConfirm(true)} />

      <ConfirmDialog
        visible={confirm}
        title="Sign out?"
        message="Your coins and profile stay on this phone."
        confirmTitle="Sign out"
        cancelTitle="Cancel"
        destructive
        onConfirm={() => { setConfirm(false); signOut(); router.replace('/login'); }}
        onCancel={() => setConfirm(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.6 },
  value: { fontSize: 16, fontWeight: '600' },
});
