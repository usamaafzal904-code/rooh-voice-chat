import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/screen';
import { Card } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { formatNumber } from '@/lib/catalog';
import { useStore } from '@/lib/store';

const KEY='rooh_store_demo_v1';
const ITEMS=[
 {id:'frame_rose',name:'Rose Frame',emoji:'🌹',price:300000,kind:'Frame'},
 {id:'frame_crown',name:'Royal Crown Frame',emoji:'👑',price:900000,kind:'Frame'},
 {id:'frame_star',name:'Galaxy Star Frame',emoji:'🌟',price:1800000,kind:'Frame'},
 {id:'frame_heart',name:'Love Heart Frame',emoji:'💖',price:1200000,kind:'Frame'},
 {id:'room_gold',name:'Golden Room Theme',emoji:'✨',price:2400000,kind:'Room'},
 {id:'room_space',name:'Space Room Theme',emoji:'🚀',price:3600000,kind:'Room'},
];
export default function StoreScreen(){
 const c=useColors(); const {wallet,spendCoins}=useStore(); const [owned,setOwned]=useState<string[]>([]); const [equipped,setEquipped]=useState(''); const [tab,setTab]=useState<'All'|'Frame'|'Room'>('All'); const [msg,setMsg]=useState('');
 useEffect(()=>{AsyncStorage.getItem(KEY).then(v=>{if(v){const x=JSON.parse(v);setOwned(x.owned||[]);setEquipped(x.equipped||'')}}).catch(()=>setMsg('Could not load Store inventory.'))},[]);
 async function persist(o:string[],e:string){setOwned(o);setEquipped(e);await AsyncStorage.setItem(KEY,JSON.stringify({owned:o,equipped:e}))}
 async function buy(id:string,price:number){if(owned.includes(id)){setMsg('You already own this item.');return}if(!spendCoins(price,'coin_out','Store item purchase')){setMsg('Not enough coins.');return}try{await persist([...owned,id],equipped);setMsg('Item added to your demo inventory.')}catch{setMsg('Could not save item. Please reopen Store.')}}
 async function equip(id:string){if(!owned.includes(id))return;await persist(owned,id);setMsg('Item equipped.')}
 return <Screen>
  <Card><Text style={{color:c.muted,fontSize:12}}>YOUR COINS</Text><Text style={[s.balance,{color:c.gold}]}>{formatNumber(wallet.coins)}</Text><Text style={{color:c.muted,fontSize:12}}>Demo Store · purchases use demo coins only</Text></Card>
  <View style={s.tabs}>{(['All','Frame','Room'] as const).map(t=><Pressable key={t} onPress={()=>setTab(t)} style={[s.tab,{backgroundColor:tab===t?c.primary:c.card,borderColor:c.border}]}><Text style={{color:tab===t?c.onPrimary:c.text,fontWeight:'700'}}>{t==='Frame'?'Frames':t==='Room'?'Room themes':t}</Text></Pressable>)}</View>
  {ITEMS.filter(x=>tab==='All'||x.kind===tab).map(item=><Card key={item.id}><View style={s.row}><Text style={{fontSize:36}}>{item.emoji}</Text><View style={{flex:1}}><Text style={{color:c.text,fontWeight:'800'}}>{item.name}</Text><Text style={{color:c.muted,fontSize:12}}>{item.kind} · {formatNumber(item.price)} coins</Text></View><Pressable onPress={()=>owned.includes(item.id)?equip(item.id):buy(item.id,item.price)} style={[s.action,{backgroundColor:c.primary}]}><Text style={{color:c.onPrimary,fontWeight:'800'}}>{owned.includes(item.id)?(equipped===item.id?'Equipped':'Equip'):'Get'}</Text></Pressable></View></Card>)}
  {!!msg&&<Text style={{color:c.primary,fontWeight:'600'}}>{msg}</Text>}
  <Text style={{color:c.muted,fontSize:12}}>Inventory and equipped selection are stored locally in this demo build. Server sync and animated premium assets are not enabled yet.</Text>
 </Screen>
}
const s=StyleSheet.create({balance:{fontSize:30,fontWeight:'900'},tabs:{flexDirection:'row',gap:spacing.sm},tab:{paddingHorizontal:spacing.md,paddingVertical:9,borderRadius:radius.pill,borderWidth:1},row:{flexDirection:'row',alignItems:'center',gap:spacing.md},action:{paddingHorizontal:14,paddingVertical:9,borderRadius:radius.pill}});
