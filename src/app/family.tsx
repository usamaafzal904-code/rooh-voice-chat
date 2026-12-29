import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/components/screen';
import { Button, Card } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { useStore } from '@/lib/store';

type FamilyData = { name: string; dp: string; ownerId: string; createdAt: string };
const KEY = 'rooh_family_demo_v1';

export default function FamilyScreen() {
  const c = useColors();
  const { profile } = useStore();
  const [name, setName] = useState('');
  const [dp, setDp] = useState('');
  const [family, setFamily] = useState<FamilyData | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => { AsyncStorage.getItem(KEY).then(v => { if (v) { const f = JSON.parse(v) as FamilyData; setFamily(f); setName(f.name); setDp(f.dp); } }).catch(() => setMessage('Family data could not be loaded.')); }, []);
  async function chooseDp() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { setMessage('Please allow photo library access to choose a Family DP.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1,1], quality: 0.85 });
    if (!result.canceled && result.assets[0]?.uri) setDp(result.assets[0].uri);
  }
  async function save() {
    const clean = name.trim();
    if (clean.length < 3) { setMessage('Family name must be at least 3 characters.'); return; }
    const data: FamilyData = { name: clean, dp, ownerId: profile.id, createdAt: family?.createdAt ?? new Date().toISOString() };
    try { await AsyncStorage.setItem(KEY, JSON.stringify(data)); setFamily(data); setMessage('Family created/updated on this device.'); }
    catch { setMessage('Could not save Family. Please try again.'); }
  }
  return <Screen>
    <Card>
      <Text style={[s.heading,{color:c.text}]}>Create your Family</Text>
      <Text style={{color:c.muted}}>Choose your own Family name and display picture. The account that creates it is shown as the Family owner.</Text>
      <Pressable onPress={chooseDp} style={[s.dp,{backgroundColor:c.cardAlt,borderColor:c.border}]}>
        {dp ? <Image source={{uri:dp}} style={s.image}/> : <Text style={{fontSize:34}}>＋</Text>}
      </Pressable>
      <Text style={{color:c.muted,textAlign:'center'}}>Tap to select Family DP</Text>
      <TextInput value={name} onChangeText={setName} placeholder="Enter Family name" placeholderTextColor={c.muted} style={[s.input,{color:c.text,borderColor:c.border,backgroundColor:c.cardAlt}]}/>
      <Button title={family ? 'Save Family changes' : 'Create Family'} onPress={save}/>
      {!!message && <Text style={{color:c.primary}}>{message}</Text>}
    </Card>
    {family && <Card>
      <Text style={[s.heading,{color:c.text}]}>Your Family</Text>
      <View style={s.row}>{family.dp ? <Image source={{uri:family.dp}} style={s.smallDp}/> : <Text style={{fontSize:30}}>👑</Text>}
        <View style={{flex:1}}><Text style={{color:c.text,fontWeight:'800'}}>{family.name}</Text><Text style={{color:c.muted,fontSize:12}}>Owner: {profile.name || profile.id}</Text></View>
      </View>
      <Text style={{color:c.muted,fontSize:12}}>This first demo version saves the Family on this device. Online member invitations and cross-device membership need the live backend.</Text>
    </Card>}
  </Screen>;
}
const s=StyleSheet.create({heading:{fontSize:19,fontWeight:'800'},dp:{width:104,height:104,borderRadius:52,borderWidth:1,alignSelf:'center',alignItems:'center',justifyContent:'center',overflow:'hidden',marginTop:spacing.md},image:{width:'100%',height:'100%'},input:{borderWidth:1,borderRadius:12,padding:13,marginVertical:spacing.md},row:{flexDirection:'row',alignItems:'center',gap:12},smallDp:{width:56,height:56,borderRadius:28}});
