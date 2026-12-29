import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/screen';
import { Card } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { VIP_TIERS, formatNumber } from '@/lib/catalog';
import { isVipActive, useStore } from '@/lib/store';
export default function VipScreen(){
 const c=useColors();const {profile}=useStore();const active=isVipActive(profile);
 return <Screen>
  <Card><Text style={{color:c.muted,fontSize:12}}>YOUR VIP STATUS</Text><Text style={[s.current,{color:c.gold}]}>{active?'VIP '+profile.vipLevel:'Not a VIP yet'}</Text><Text style={{color:c.muted,fontSize:12}}>{active?'Valid until '+new Date(profile.vipUntil).toLocaleDateString():'VIP noble levels 1–8'}</Text><Text style={{color:c.muted,fontSize:12,marginTop:8}}>Demo build: VIP purchase is disabled. This comparison follows the reference video; secure purchase and reward delivery require the live backend.</Text></Card>
  <Card><Text style={[s.heading,{color:c.text}]}>VIP level comparison</Text><View style={s.tableHead}><Text style={[s.hcell,{color:c.muted}]}>Level</Text><Text style={[s.hcell,{color:c.muted}]}>30-day price</Text><Text style={[s.hcell,{color:c.muted}]}>Daily coins</Text><Text style={[s.hcell,{color:c.muted}]}>EXP+</Text></View>
  {VIP_TIERS.map(t=><View key={t.level} style={[s.tableRow,{borderTopColor:c.border}]}><Text style={[s.cell,{color:c.gold,fontWeight:'900'}]}>VIP {t.level}</Text><Text style={[s.cell,{color:c.text}]}>$ {t.usd}</Text><Text style={[s.cell,{color:c.text}]}>{formatNumber(t.dailyCoins)}</Text><Text style={[s.cell,{color:c.text}]}>{t.bonusPct}%</Text></View>)}</Card>
  {VIP_TIERS.map(t=><Card key={'detail'+t.level}><View style={s.row}><View style={[s.badge,{backgroundColor:c.goldSoft,borderColor:c.gold}]}><Text style={{color:c.gold,fontWeight:'900'}}>VIP {t.level}</Text></View><View style={{flex:1}}><Text style={{color:c.text,fontWeight:'800'}}>{formatNumber(t.dailyCoins*30)} total sign-in coins / 30 days</Text><Text style={{color:c.muted,fontSize:12}}>$ {t.usd} / 30 days · {t.bonusPct}% EXP acceleration</Text></View></View><Text style={{color:c.muted,fontSize:12,marginTop:8}}>{t.perks.join(' · ')}</Text></Card>)}
 </Screen>
}
const s=StyleSheet.create({current:{fontSize:26,fontWeight:'900'},heading:{fontSize:17,fontWeight:'800'},row:{flexDirection:'row',alignItems:'center',gap:spacing.sm},badge:{borderRadius:radius.md,borderWidth:1,paddingHorizontal:10,paddingVertical:6},tableHead:{flexDirection:'row',paddingVertical:8},tableRow:{flexDirection:'row',paddingVertical:10,borderTopWidth:StyleSheet.hairlineWidth},hcell:{flex:1,fontSize:10,fontWeight:'800',textAlign:'center'},cell:{flex:1,fontSize:11,textAlign:'center',fontWeight:'600'}});
