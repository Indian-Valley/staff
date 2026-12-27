import OrderLine from '@/components/orders/OrderLine'
import { byType, MostOrdered, Takings, Totals } from '@/components/orders/Stats'
import { IconButton } from '@/components/ui/Button'
import { Empty } from '@/components/ui/Feedback'
import Row, { Group } from '@/components/ui/Row'
import { listContent, Page } from '@/components/ui/Screen'
import Text from '@/components/ui/Text'
import usePullToRefresh from '@/components/ui/usePullToRefresh'
import { useOrders } from '@/lib/orders'
import { openOrder } from '@/lib/ordersView'
import { summarise } from '@/lib/orderStats'
import { checkForOrders } from '@/services/live'
import { useIsFocused, useRouter } from 'expo-router'
import { useMemo, useRef } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'

const keyOf = order => String(order.id)
const renderOrder = ({ item }) => <OrderLine order={item} onPress={openOrder}/>

export default function SummaryPage() {

    const router = useRouter()
    const orders = useOrdersWhileShowing()
    const stats = useMemo(() => summarise(orders), [orders])
    const refreshControl = usePullToRefresh(checkForOrders)

    const seeReports = () => router.navigate('/reports')

    return (
        <Page title="Today" right={<IconButton name="calendar-month" label="Past days" onPress={seeReports}/>}>
            <FlatList data={orders}
                      keyExtractor={keyOf}
                      renderItem={renderOrder}
                      refreshControl={refreshControl}
                      initialNumToRender={4}
                      maxToRenderPerBatch={6}
                      windowSize={7}
                      showsVerticalScrollIndicator={false}
                      contentContainerStyle={listContent}
                      ListHeaderComponent={
                          <View style={styles.overview}>
                              <Takings title="Taken today" stats={stats}/>
                              <Totals totals={byType(stats)}/>
                              <MostOrdered items={stats.topItems} limit={5}/>
                              <Group>
                                  <Row icon="calendar-month" title="Past days and weeks" subtitle="Takings, orders, and closing old ones" onPress={seeReports}/>
                              </Group>
                              {orders.length > 0 && <Text variant="eyebrow" accessibilityRole="header" style={styles.title}>Today's orders</Text>}
                          </View>
                      }
                      ListEmptyComponent={<Empty icon="receipt-text-outline" title="No orders yet today"/>}/>
        </Page>
    )
}

/** Today's orders, as they last were while this page was showing: adding them up out of sight would slow down whatever is. */
function useOrdersWhileShowing() {
    const showing = useIsFocused()
    const seen = useRef(null)
    return useOrders(({ orders }) => {
        if (showing || !seen.current) seen.current = orders
        return seen.current
    })
}

const styles = StyleSheet.create({
    overview: { gap: 12 },
    title: { marginTop: 8, marginLeft: 4 }
})
