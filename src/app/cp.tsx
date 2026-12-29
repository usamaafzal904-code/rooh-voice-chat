import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/components/screen';
import { Button, Card } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { useStore } from '@/lib/store';
const KEY='rooh_cp_demo_v2';
type CP={uid:string;nickname:string;badge:string;since:string};
export default function CpScreen(){
const c=useColors();const {profile}=useStore();const [uid,setUid]=useState('');const [nickname,setNickname]=useState('');const [cp,setCp]=useState<CP|null>(null);const [msg,setMsg]=useState('');
useEffect(()=>{AsyncStorage.getItem(KEY).then(v=>{if(v){const x=JSON.parse(v) as CP;setCp(x);setUid(x.uid);setNickname(x.nickname)}}).catch(()=>setMsg('Could not load CP details.'))},[]);
async function link(){const id=uid.trim();if(id.length<3||id===profile.id){setMsg('Enter your partner’s valid UID.');return}const data={uid:id,nickname:nickname.trim(),badge:'💞 CP PARTNER',since:new Date().toISOString()};try{await AsyncStorage.setItem(KEY,JSON.stringify(data));setCp(data);setMsg('CP badge added to your demo profile.')}catch{setMsg('Could not save CP partner.')}}
async function unlink(){await AsyncStorage.removeItem(KEY);setCp(null);setUid('');setNickname('');setMsg('CP badge removed.')}
return <Screen><Card><Text style={[s.title,{color:c.text}]}>CP Partnership</Text><Text style={{color:c.muted}}>Enter your partner’s Rooh UID to display a CP partner badge on your demo profile.</Text><View style={s.hearts}><Text style={{fontSize:40}}>💞</Text><Text style={{fontSize:34}}>👤</Text></View>
<TextInput value={uid} onChangeText={setUid} placeholder="Partner Rooh UID" placeholderTextColor={c.muted} autoCapitalize="none" style={[s.input,{color:c.text,backgroundColor:c.cardAlt,borderColor:c.border}]}/>
<TextInput value={nickname} onChangeText={setNickname} placeholder="Partner display name (optional)" placeholderTextColor={c.muted} style={[s.input,{color:c.text,backgroundColor:c.cardAlt,borderColor:c.border}]}/>
<Button title={cp?'Update CP partner':'Link CP partner'} onPress={link}/>{!!cp&&<Button title="Remove CP badge" variant="secondary" onPress={unlink}/>} {!!msg&&<Text style={{color:c.primary}}>{msg}</Text>}</Card>
<Card><Text style={[s.title,{color:c.text}]}>Your CP badge</Text>{cp?<View style={s.badge}><Text style={{fontSize:26}}>💞</Text><View style={{flex:1}}><Text style={{color:c.gold,fontWeight:'900'}}>CP PARTNER</Text><Text style={{color:c.text,fontWeight:'700'}}>{cp.nickname||'Partner'} · UID {cp.uid}</Text><Text style={{color:c.muted,fontSize:11}}>Linked {new Date(cp.since).toLocaleDateString()}</Text></View></View>:<Text style={{color:c.muted}}>No CP partner linked yet.</Text>}<Text style={{color:c.muted,fontSize:12,marginTop:10}}>Demo note: badge is local to this phone. Reciprocal partner consent, shared CP levels, gifts and cross-account sync need server-side pairing.</Text></Card></Screen>}
const s=StyleSheet.create({title:{fontSize:19,fontWeight:'800'},hearts:{flexDirection:'row',justifyContent:'center',gap:26,padding:spacing.lg},input:{borderWidth:1,borderRadius:12,padding:13,marginVertical:spacing.sm},badge:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:'rgba(245,196,81,0.10)',padding:12,borderRadius:12}});