import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/components/screen';
import { Button, Card } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { useStore } from '@/lib/store';

const KEY='rooh_cp_demo_v1';
export default function CpScreen(){
 const c=useColors(); const {profile}=useStore(); const [partner,setPartner]=useState(''); const [saved,setSaved]=useState('');
 const [msg,setMsg]=useState('');
 useEffect(()=>{AsyncStorage.getItem(KEY).then(v=>{if(v){setSaved(v);setPartner(v)}}).catch(()=>setMsg('Could not load CP details.'))},[]);
 async function save(){const v=partner.trim();if(!v||v===profile.id){setMsg('Enter your partner UID.');return}try{await AsyncStorage.setItem(KEY,v);setSaved(v);setMsg('CP partner saved on this device.')}catch{setMsg('Could not save CP partner.')}}
 async function unlink(){await AsyncStorage.removeItem(KEY);setSaved('');setPartner('');setMsg('CP link removed.')}
 return <Screen>
  <Card><Text style={[s.title,{color:c.text}]}>CP Partnership</Text><Text style={{color:c.muted}}>Link your profile with another Rooh user using their UID. CP status and gifts are shown here in demo mode.</Text>
   <View style={s.hearts}><Text style={{fontSize:38}}>💞</Text><Text style={{fontSize:38}}>👤</Text></View>
   <TextInput value={partner} onChangeText={setPartner} placeholder="Partner UID" placeholderTextColor={c.muted} autoCapitalize="none" style={[s.input,{color:c.text,backgroundColor:c.cardAlt,borderColor:c.border}]}/>
   <Button title="Save CP partner" onPress={save}/>{!!saved&&<Button title="Unlink CP" onPress={unlink}/>}
   {!!msg&&<Text style={{color:c.primary}}>{msg}</Text>}
  </Card>
  <Card><Text style={[s.title,{color:c.text}]}>CP Profile</Text><Text style={{color:c.muted}}>You: {profile.name || 'Your profile'}</Text><Text style={{color:c.muted}}>Partner UID: {saved || 'Not linked'}</Text><Text style={{color:c.muted,fontSize:12,marginTop:8}}>Demo limitation: partner verification, shared CP levels, online gifts and cross-account sync are not active until the backend is connected.</Text></Card>
 </Screen>
}
const s=StyleSheet.create({title:{fontSize:19,fontWeight:'800'},hearts:{flexDirection:'row',justifyContent:'center',gap:26,padding:spacing.lg},input:{borderWidth:1,borderRadius:12,padding:13,marginVertical:spacing.md}});
