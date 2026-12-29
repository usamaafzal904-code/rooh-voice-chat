import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/screen';
import { Card } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { formatNumber } from '@/lib/catalog';
import { useStore } from '@/lib/store';
const KEY='rooh_store_demo_v2';
const ITEMS=[
{id:'car_gold',name:'Golden Sports Car',emoji:'🏎️',price:3600000,kind:'Car',detail:'Car display decoration · 7 days'},
{id:'frame_rose',name:'Rose Profile Frame',emoji:'🌹',price:300000,kind:'Profile Frames',detail:'Decorative profile border · 7 days'},
{id:'frame_crown',name:'Royal Crown Frame',emoji:'👑',price:900000,kind:'Profile Frames',detail:'Royal profile border · 7 days'},
{id:'frame_star',name:'Galaxy Star Frame',emoji:'🌟',price:1800000,kind:'Profile Frames',detail:'Galaxy profile border · 7 days'},
{id:'frame_heart',name:'Love Heart Frame',emoji:'💖',price:1200000,kind:'Profile Frames',detail:'Romantic profile border · 7 days'},
{id:'lucky_aura',name:'Lucky Aura',emoji:'✨',price:1000000,kind:'Lucky Accessories',detail:'Lucky profile accessory · 7 days'},
{id:'ring_gold',name:'Golden Ring',emoji:'💍',price:180000,kind:'Rings',detail:'Profile ring decoration · 7 days'},
{id:'card_royal',name:'Royal Profile Card',emoji:'🪪',price:1500000,kind:'Profile Cards',detail:'Gold profile card style · 7 days'},
{id:'card_neon',name:'Neon Profile Card',emoji:'💠',price:2100000,kind:'Profile Cards',detail:'Neon profile card style · 7 days'},
{id:'entry_car',name:'Royal Car Entry',emoji:'🏎️',price:3000000,kind:'Entrance Special',detail:'Entrance effect preview · 7 days'},
{id:'entry_wings',name:'Angel Wings Entry',emoji:'🪽',price:4500000,kind:'Entrance Special',detail:'Entrance effect preview · 7 days'},
{id:'room_gold',name:'Golden Room Theme',emoji:'✨',price:2400000,kind:'Room Themes',detail:'Gold room background theme'},
{id:'room_space',name:'Space Room Theme',emoji:'🚀',price:3600000,kind:'Room Themes',detail:'Space room background theme'}];
const TABS=['All','Car','Profile Frames','Lucky Accessories','Rings','Profile Cards','Entrance Special','Room Themes'];
export default function StoreScreen(){
const c=useColors();const {wallet,spendCoins}=useStore();const [owned,setOwned]=useState<string[]>([]);const [equipped,setEquipped]=useState<Record<string,string>>({});const [tab,setTab]=useState('All');const [msg,setMsg]=useState('');
useEffect(()=>{AsyncStorage.getItem(KEY).then(v=>{if(v){const x=JSON.parse(v);setOwned(x.owned||[]);setEquipped(x.equipped||{})}}).catch(()=>setMsg('Could not load Store inventory.'))},[]);
async function persist(o:string[],e:Record<string,string>){setOwned(o);setEquipped(e);await AsyncStorage.setItem(KEY,JSON.stringify({owned:o,equipped:e}))}
async function get(id:string,price:number){if(owned.includes(id)){setMsg('You already own this item.');return}if(!spendCoins(price,'coin_out','Store item purchase')){setMsg('Not enough coins.');return}try{await persist([...owned,id],equipped);setMsg('Item added to demo inventory.')}catch{setMsg('Could not save item.')}}
async function equip(id:string,kind:string){if(!owned.includes(id))return;await persist(owned,{...equipped,[kind]:id});setMsg('Item equipped for your demo profile.')}
return <Screen><Card><Text style={{color:c.muted,fontSize:12}}>YOUR COINS</Text><Text style={[s.balance,{color:c.gold}]}>{formatNumber(wallet.coins)}</Text><Text style={{color:c.muted,fontSize:12}}>Demo Store · uses demo coins only</Text></Card>
<View style={s.tabs}>{TABS.map(t=><Pressable key={t} onPress={()=>setTab(t)} style={[s.tab,{backgroundColor:tab===t?c.primary:c.card,borderColor:c.border}]}><Text style={{color:tab===t?c.onPrimary:c.text,fontWeight:'700',fontSize:11}}>{t}</Text></Pressable>)}</View>
{ITEMS.filter(x=>tab==='All'||x.kind===tab).map(item=><Card key={item.id}><View style={s.row}><Text style={{fontSize:34}}>{item.emoji}</Text><View style={{flex:1}}><Text style={{color:c.text,fontWeight:'800'}}>{item.name}</Text><Text style={{color:c.muted,fontSize:12}}>{item.detail}</Text><Text style={{color:c.gold,fontSize:12,fontWeight:'700'}}>{formatNumber(item.price)} coins</Text></View><Pressable onPress={()=>owned.includes(item.id)?equip(item.id,item.kind):get(item.id,item.price)} style={[s.action,{backgroundColor:c.primary}]}><Text style={{color:c.onPrimary,fontWeight:'800'}}>{owned.includes(item.id)?equipped[item.kind]===item.id?'Equipped':'Equip':'Get'}</Text></Pressable></View></Card>)}
{!!msg&&<Text style={{color:c.primary,fontWeight:'600'}}>{msg}</Text>}<Text style={{color:c.muted,fontSize:12}}>Categories follow the reference Shop: Car, Profile, Lucky accessories, Ring, Profile card and Entrance. Demo previews use original emoji artwork; animated assets, official item prices and account-wide ownership require backend/assets integration.</Text></Screen>}
const s=StyleSheet.create({balance:{fontSize:30,fontWeight:'900'},tabs:{flexDirection:'row',flexWrap:'wrap',gap:spacing.sm},tab:{paddingHorizontal:spacing.sm,paddingVertical:9,borderRadius:radius.pill,borderWidth:1},row:{flexDirection:'row',alignItems:'center',gap:spacing.md},action:{paddingHorizontal:14,paddingVertical:9,borderRadius:radius.pill}});
