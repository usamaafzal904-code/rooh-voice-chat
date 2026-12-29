import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/screen';
import { Card } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { VIP_TIERS, formatNumber, usdToCoins } from '@/lib/catalog';
import { isVipActive, useStore } from '@/lib/store';

export default function VipScreen(){
 const c=useColors(); const {profile}=useStore(); const active=isVipActive(profile);
 return <Screen>
  <Card><Text style={{color:c.muted,fontSize:12}}>YOUR VIP STATUS</Text><Text style={[s.current,{color:c.gold}]}>{active?'VIP '+profile.vipLevel:'Not a VIP yet'}</Text><Text style={{color:c.muted,fontSize:12}}>{active?'Valid until '+new Date(profile.vipUntil).toLocaleDateString():'VIP levels and privileges preview'}</Text><Text style={{color:c.muted,fontSize:12,marginTop:8}}>Demo build: VIP purchase is disabled. The live purchase system will be enabled after secure backend/payment setup.</Text></Card>
  {VIP_TIERS.map(t=><Card key={t.level}><View style={s.row}><View style={[s.badge,{backgroundColor:c.goldSoft,borderColor:c.gold}]}><Text style={{color:c.gold,fontWeight:'800'}}>VIP {t.level}</Text></View><View style={{flex:1}}><Text style={{color:c.text,fontWeight:'800'}}>VIP {t.level} privileges</Text><Text style={{color:c.muted,fontSize:12}}>{formatNumber(t.dailyCoins)} daily sign-in coins · +{t.bonusPct}% gift bonus</Text></View></View><Text style={{color:c.muted,fontSize:12,marginTop:8}}>{t.perks.join(' · ')}</Text><Text style={{color:c.muted,fontSize:11,marginTop:4}}>Reference price: {formatNumber(usdToCoins(t.usd))} coins / 30 days (not purchasable in demo)</Text></Card>)}
 </Screen>
}
const s=StyleSheet.create({current:{fontSize:26,fontWeight:'800'},row:{flexDirection:'row',alignItems:'center',gap:spacing.sm},badge:{borderRadius:radius.md,borderWidth:1,paddingHorizontal:10,paddingVertical:6}});
