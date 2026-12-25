import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card, TextField } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';

type Props = {
  /** Name from the login step, shown as the default display name. */
  defaultName: string;
  onCreated: (email: string, name: string, uid: string) => void;
};

/** Step 2 of the flow: after login the user creates their ID with an email. */
export function CreateIdScreen({ defaultName, onCreated }: Props) {
  const colors = useColors();
  const [email, setEmail] = useState('');
  const [name, setName] = useState(defaultName);
  const [error, setError] = useState<string | null>(null);

  function submit() {
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError('Sahi email likhein (jaise aap@example.com).');
      return;
    }
    if (name.trim().length < 2) {
      setError('Apna naam likhein (kam az kam 2 letters).');
      return;
    }
    setError(null);
    // A stable numeric ID derived from the email, like the reference app's 8-digit IDs.
    let hash = 0;
    for (let i = 0; i < clean.length; i += 1) hash = (hash * 31 + clean.charCodeAt(i)) % 90000000;
    const uid = String(10000000 + hash);
    onCreated(clean, name.trim(), uid);
  }

  return (
    <Screen>
      <View style={styles.hero}>
        <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name="mail-open-outline" size={40} color={colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Apni ID banayein</Text>
        <Text style={[styles.sub, { color: colors.muted }]}>
          Email daal kar apni Saaky ID banayein — isi ID se aap room mein nazar aayenge.
        </Text>
      </View>

      <Card>
        <TextField
          label="Email"
          placeholder="aap@example.com"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TextField
          label="Display name"
          placeholder="Apna naam"
          value={name}
          onChangeText={setName}
          maxLength={24}
        />
        {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
        <Button title="ID banayein" icon="checkmark-circle-outline" onPress={submit} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg },
  icon: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '900' },
  sub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  error: { fontSize: 13, fontWeight: '600' },
});
