import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/screen';
import { Card } from '@/components/ui';
import { spacing, useColors } from '@/constants/theme';
import { formatNumber } from '@/lib/catalog';
import { useStore } from '@/lib/store';

const STEPS=[0,100000,500000,1500000,5000000,15000000,50000000,150000000,500000000,1500000000];
export default function LevelsScreen(){
 const c=useColors(); const {wallet,profile}=useStore();
 const earned=useMemo(()=>wallet.tx.filter(t=>t.kind==='gift_sent').reduce((n,t)=>n+Math.abs(t.amount),0),[wallet.tx]);
 const level=Math.max(1,STEPS.reduce((v,x,i)=>earned>=x?i+1:v,1));
 const next=STEPS[Math.min(level,STEPS.length-1)]??STEPS[STEPS.length-1];
 const prev=STEPS[level-1]??0; const progress=next===prev?1:Math.max(0,Math.min(1,(earned-prev)/(next-prev)));
 return <Screen>
  <Card><Text style={{color:c.muted,fontSize:12}}>YOUR WEALTH LEVEL</Text><Text style={[s.big,{color:c.gold}]}>LEVEL {level}</Text><Text style={{color:c.text,fontWeight:'700'}}>{profile.name||'Your profile'}</Text><Text style={{color:c.muted,fontSize:12}}>Gift spend recorded on this device: {formatNumber(earned)} coins</Text><View style={[s.track,{backgroundColor:c.cardAlt}]}><View style={[s.fill,{backgroundColor:c.gold,width:(String(progress*100)+'%') as `${number}%`}]}/></View><Text style={{color:c.muted,fontSize:12}}>{formatNumber(Math.max(0,next-earned))} coins to next level</Text></Card>
  <Card><Text style={[s.heading,{color:c.text}]}>Level rewards</Text>{STEPS.slice(0,9).map((v,i)=><View key={i} style={[s.row,{borderTopColor:c.border}]}><Text style={{color:c.gold,fontWeight:'900',width:68}}>LV {i+1}</Text><Text style={{color:c.text,flex:1}}>{i===0?'New member badge':i===1?'Level profile label':i===2?'Bronze nameplate':i===3?'Silver nameplate':i===4?'Gold nameplate':i===5?'Premium profile card':i===6?'Special entrance preview':i===7?'Elite level badge':'Legend level badge'}</Text><Text style={{color:c.muted,fontSize:11}}>{formatNumber(v)}+</Text></View>)}</Card>
  <Text style={{color:c.muted,fontSize:12}}>Demo progress is calculated from gift transactions saved on this phone. Server-wide rankings and verified reward grants require backend integration.</Text>
 </Screen>
}
const s=StyleSheet.create({big:{fontSize:32,fontWeight:'900'},heading:{fontSize:17,fontWeight:'800'},track:{height:10,borderRadius:8,overflow:'hidden',marginVertical:12},fill:{height:'100%',borderRadius:8},row:{flexDirection:'row',alignItems:'center',paddingVertical:10,borderTopWidth:StyleSheet.hairlineWidth,gap:spacing.sm}});
