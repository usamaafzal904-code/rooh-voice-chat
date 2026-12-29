import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/screen';
import { Card } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { formatNumber } from '@/lib/catalog';
import { useStore } from '@/lib/store';
const KING_TARGET=27_000_000_000;
export default function LevelsScreen(){
 const c=useColors();const {wallet,profile}=useStore();
 const rechargeTotal=useMemo(()=>wallet.tx.filter(t=>t.kind==='coin_in').reduce((n,t)=>n+Math.max(0,t.amount),0),[wallet.tx]);
 const progress=Math.max(0,Math.min(1,rechargeTotal/KING_TARGET));
 return <Screen>
  <Card><Text style={{color:c.muted,fontSize:12}}>YOUR WEALTH LEVEL</Text><Text style={[s.big,{color:c.gold}]}>LEVEL {profile.wealthLevel}</Text><Text style={{color:c.text,fontWeight:'700'}}>{profile.name||'Your profile'}</Text><Text style={{color:c.muted,fontSize:12}}>Accumulated recharge coins recorded on this device: {formatNumber(rechargeTotal)}</Text><View style={[s.track,{backgroundColor:c.cardAlt}]}><View style={[s.fill,{backgroundColor:c.gold,width:(String(progress*100)+'%') as `${number}%`}]}/></View><Text style={{color:c.muted,fontSize:12}}>{formatNumber(Math.max(0,KING_TARGET-rechargeTotal))} coins to King of Wealth</Text></Card>
  <Card><Text style={[s.heading,{color:c.text}]}>👑 King of Wealth</Text><Text style={{color:c.muted}}>The reference app shows the King of Wealth upgrade based on accumulated recharge coins.</Text><Text style={{color:c.gold,fontSize:22,fontWeight:'900',marginTop:8}}>{formatNumber(rechargeTotal)} / {formatNumber(KING_TARGET)}</Text><Text style={{color:c.muted,fontSize:12}}>Goal: 27,000,000,000 accumulated recharge coins</Text></Card>
  <Text style={{color:c.muted,fontSize:12}}>Demo progress uses coin-in transactions saved on this phone. Lifetime server totals, global ranking and official level rewards require backend integration.</Text>
 </Screen>
}
const s=StyleSheet.create({big:{fontSize:32,fontWeight:'900'},heading:{fontSize:17,fontWeight:'800'},track:{height:10,borderRadius:8,overflow:'hidden',marginVertical:12},fill:{height:'100%',borderRadius:8}});
