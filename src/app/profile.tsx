import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card, TextField } from '@/components/ui';
import { RoleBadge } from '@/components/verified-tick';
import { radius, spacing, useColors } from '@/constants/theme';
import { uploadAvatar } from '@/lib/firebase';
import { roleOf } from '@/lib/roles';
import { useStore } from '@/lib/store';

export default function ProfileScreen() {
  const colors = useColors();
  const { profile, setProfile } = useStore();
  const role = roleOf(profile);
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [avatar, setAvatar] = useState(profile.avatar ?? '');
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [cpUid, setCpUid] = useState('');
  const [equipped, setEquipped] = useState<Record<string, string>>({});
  useEffect(() => {
    AsyncStorage.getItem('rooh_cp_demo_v2').then((v) => { if (v) setCpUid(JSON.parse(v).uid || ''); }).catch(() => {});
    AsyncStorage.getItem('rooh_store_demo_v2').then((v) => { if (v) setEquipped(JSON.parse(v).equipped || {}); }).catch(() => {});
  }, []);

  async function pickPhoto() {
    setErr(null);
    if (Platform.OS === 'web') {
      setErr('Photo picker works on the phone app.');
      return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setErr('Photo permission is needed to choose a profile photo.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (res.canceled || !res.assets[0]) return;
    const uri = res.assets[0].uri;
    setBusy(true);
    const uploaded = await uploadAvatar(uri, profile.id || 'user');
    setBusy(false);
    setAvatar(uploaded ?? uri);
    if (!uploaded) setMsg('Photo set on this phone. Connect Firebase Storage to sync it to the cloud.');
  }

  function save() {
    if (name.trim().length < 2) {
      setErr('Name must be at least 2 characters.');
      return;
    }
    setProfile((p) => ({ ...p, name: name.trim(), bio: bio.trim(), avatar }));
    setMsg('Profile saved.');
    setErr(null);
  }

  return (
    <Screen>
      <Card>
        <View style={styles.head}>
          <Pressable onPress={pickPhoto} style={[styles.avatar, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
            {avatar ? (
              <Image source={{ uri: avatar }} style={styles.avatarImg} />
            ) : (
              <Text style={{ fontSize: 34 }}>🐱</Text>
            )}
          </Pressable>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: colors.text, fontWeight: '700' }}>Profile photo</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>Tap the photo to change it.</Text>
            <Button title={busy ? 'Uploading...' : 'Choose photo'} variant="secondary" icon="image-outline" onPress={pickPhoto} loading={busy} />
          </View>
        </View>
      </Card>

      <Card>
        {role.label ? <RoleBadge label={role.label} size={14} /> : null}
        <Text style={{ color: colors.muted, fontSize: 12 }}>MY USER ID</Text>
        <Text style={[styles.id, { color: colors.gold }]} selectable>{profile.id || '—'}</Text>
        <Text style={{ color: colors.muted, fontSize: 12 }}>
          Share this ID with friends so they can send you gifts.
        </Text>
      </Card>

      <Card>
        <Text style={{ color: colors.gold, fontSize: 17, fontWeight: '900' }}>VIP {profile.vipLevel || 0} · WEALTH LV.{profile.wealthLevel}</Text>
        <Text style={{ color: colors.text, fontWeight: '800', marginTop: 6 }}>{name || 'Your profile card'}</Text>
        <Text style={{ color: colors.muted, fontSize: 12 }}>Unique ID: {profile.id}</Text>
        {cpUid ? <Text style={{ color: colors.gold, fontWeight: '800', marginTop: 6 }}>💞 CP PARTNER · {cpUid}</Text> : null}
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>Frame: {equipped.Frames || 'Default'} · Profile card: {equipped['Profile Cards'] || 'Default'} · Entry: {equipped['Entry Effects'] || 'Default'}</Text>
      </Card>
      <TextField label="Name" value={name} onChangeText={setName} error={err} />
      <TextField label="Bio" value={bio} onChangeText={setBio} multiline />
      <Button title="Save profile" icon="checkmark-outline" onPress={save} />
      {msg ? <Text style={{ color: colors.success, fontWeight: '600' }}>{msg}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 84, height: 84, borderRadius: 28, borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarImg: { width: '100%', height: '100%' },
  id: { fontSize: 18, fontWeight: '800' },
});
