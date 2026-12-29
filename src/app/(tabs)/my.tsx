import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/screen';
import { Card } from '@/components/ui';
import { RoleBadge, VerifiedTick } from '@/components/verified-tick';
import { radius, spacing, useColors } from '@/constants/theme';
import { formatCoins } from '@/lib/catalog';
import { roleOf } from '@/lib/roles';
import { isVipActive, useStore } from '@/lib/store';
const MENU=[
{icon:'wallet-outline',label:'Wallet',route:'/wallet'},{icon:'diamond-outline',label:'VIP 1–8',route:'/vip'},
{icon:'storefront-outline',label:'Store · Frames · Cards · Entry',route:'/store'},{icon:'heart-outline',label:'CP Partnership',route:'/cp'},
{icon:'people-circle-outline',label:'Create Family',route:'/family'},{icon:'trophy-outline',label:'Wealth Levels',route:'/levels'},
{icon:'people-outline',label:'Invite & Earn',route:'/invite'},{icon:'create-outline',label:'Profile Card & Unique ID',route:'/profile'},{icon:'settings-outline',label:'Settings',route:'/settings'}] as const;
export default function MyScreen(){
const colors=useColors();const router=useRouter();const {profile,wallet}=useStore();const vip=isVipActive(profile);const role=roleOf(profile);const [cp,setCp]=useState('');const [frame,setFrame]=useState('');
useEffect(()=>{AsyncStorage.getItem('rooh_cp_demo_v2').then(v=>{if(v)setCp(JSON.parse(v).uid)});AsyncStorage.getItem('rooh_store_demo_v2').then(v=>{if(v){const x=JSON.parse(v);setFrame(x.equipped?.Frames||'')}})},[]);
return <Screen><Card><View style={styles.head}><View style={[styles.avatar,{backgroundColor:colors.cardAlt,borderColor:frame?colors.gold:colors.border,borderWidth:frame?3:1}]}><Text style={{fontSize:34}}>{profile.avatar?'': '🐱'}</Text>{profile.avatar?<Image source={{uri:profile.avatar}} style={styles.avatarImage}/>:null}</View><View style={{flex:1,gap:4}}><View style={styles.nameRow}><Text style={[styles.name,{color:colors.text}]} numberOfLines={1}>{profile.name}</Text>{role.verified?<VerifiedTick size={16}/>:null}{vip?<View style={[styles.vipBadge,{backgroundColor:colors.gold}]}><Text style={{color:colors.onPrimary,fontWeight:'800',fontSize:11}}>VIP {profile.vipLevel}</Text></View>:null}</View>{role.label?<RoleBadge label={role.label} size={13}/>:null}{cp?<Text style={{color:colors.gold,fontWeight:'800'}}>💞 CP PARTNER</Text>:null}<Text style={{color:colors.muted,fontSize:12}}>Unique ID: {profile.id}</Text><Text style={{color:colors.muted,fontSize:12}}>Wealth Lv.{profile.wealthLevel}</Text></View></View><Text style={{color:colors.muted}}>{profile.bio}</Text>{frame?<Text style={{color:colors.gold,fontSize:11}}>Equipped profile frame: {frame.replace('frame_','')}</Text>:null}</Card>
<View style={styles.stats}><Stat label="Coins" value={formatCoins(wallet.coins)}/><Stat label="Diamonds" value={formatCoins(wallet.diamonds)}/><Stat label="Charm" value={formatCoins(wallet.charm)}/></View>
<Card>{MENU.map((m,i)=><Pressable key={m.label} onPress={()=>router.push(m.route)} style={[styles.menuRow,i>0&&{borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:colors.border}]}><Ionicons name={m.icon} size={22} color={colors.primary}/><Text style={[styles.menuLabel,{color:colors.text}]}>{m.label}</Text><Ionicons name="chevron-forward" size={18} color={colors.muted}/></Pressable>)}</Card></Screen>}
function Stat({label,value}:{label:string;value:string}){const c=useColors();return <View style={[styles.stat,{backgroundColor:c.card,borderColor:c.border}]}><Text style={[styles.statValue,{color:c.gold}]}>{value}</Text><Text style={{color:c.muted,fontSize:12}}>{label}</Text></View>}
const styles=StyleSheet.create({head:{flexDirection:'row',alignItems:'center',gap:spacing.md},avatar:{width:68,height:68,borderRadius:24,alignItems:'center',justifyContent:'center',overflow:'hidden'},avatarImage:{width:'100%',height:'100%',position:'absolute'},nameRow:{flexDirection:'row',alignItems:'center',gap:spacing.sm},name:{fontSize:19,fontWeight:'800',flexShrink:1},vipBadge:{borderRadius:radius.pill,paddingHorizontal:8,paddingVertical:2},stats:{flexDirection:'row',gap:spacing.sm},stat:{flex:1,borderRadius:radius.md,borderWidth:1,padding:spacing.sm,alignItems:'center',gap:2},statValue:{fontWeight:'800',fontSize:15},menuRow:{flexDirection:'row',alignItems:'center',gap:spacing.md,paddingVertical:14},menuLabel:{flex:1,fontSize:14,fontWeight:'600'}});