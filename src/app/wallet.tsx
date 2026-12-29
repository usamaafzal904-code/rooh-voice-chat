import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/screen';
import { Card } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { formatNumber } from '@/lib/catalog';
import { useStore } from '@/lib/store';
export default function WalletScreen(){
 const c=useColors(); const {wallet}=useStore();
 return <Screen><Card><Text style={{color:c.muted,fontSize:12}}>COIN BALANCE</Text><Text style={[s.balance,{color:c.gold}]}>{formatNumber(wallet.coins)}</Text><Text style={{color:c.muted,fontSize:12}}>1 USD = 3,000,000 coins · Demo mode</Text><Text style={{color:c.muted,fontSize:12,marginTop:8}}>Coin purchase and recharge are hidden in this test build.</Text></Card><Card><Text style={[s.heading,{color:c.text}]}>Recent activity</Text>{wallet.tx.length===0?<Text style={{color:c.muted}}>No transactions yet.</Text>:wallet.tx.slice(0,30).map(t=><View key={t.id} style={[s.tx,{borderTopColor:c.border}]}><View style={{flex:1}}><Text style={{color:c.text,fontSize:13}}>{t.title}</Text><Text style={{color:c.muted,fontSize:11}}>{new Date(t.at).toLocaleString()}</Text></View><Text style={{color:t.amount>=0?c.success:c.danger,fontWeight:'800'}}>{t.amount>=0?'+':''}{formatNumber(t.amount)}</Text></View>)}</Card></Screen>
}
const s=StyleSheet.create({balance:{fontSize:34,fontWeight:'900'},heading:{fontSize:16,fontWeight:'800'},tx:{flexDirection:'row',alignItems:'center',paddingVertical:10,borderTopWidth:StyleSheet.hairlineWidth}});
