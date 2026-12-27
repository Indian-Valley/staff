import OrderCard from '@/components/orders/OrderCard'
import StatusTiles from '@/components/orders/StatusTiles'
import { Empty, Loading, Notice } from '@/components/ui/Feedback'
import { GUTTER, listContent, Page } from '@/components/ui/Screen'
import Text from '@/components/ui/Text'
import usePullToRefresh from '@/components/ui/usePullToRefresh'
import { STATUSES } from '@/lib/orderInfo'
import { useOrders } from '@/lib/orders'
import { useChosenList } from '@/lib/ordersView'
import { changeAccepting, checkAccepting, useAccepting } from '@/services/accepting'
import { printNewArrivals, usePrintProblem } from '@/services/autoPrint'
import { checkForOrders, useConnected } from '@/services/live'
import { useTheme } from '@/theme/ThemeContext'
import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { FlatList, Pressable, StyleSheet, View } from 'react-native'

export default function OrdersPage() {
    useFocusEffect(useCallback(() => { checkAccepting() }, []))
    return (
        <Page logo right={<StoreStatus/>} below={<StatusTiles/>}>
            <Notices/>
            <Lists/>
        </Page>
    )
}

/** Whether customers can order. Press it to change that. */
function StoreStatus() {
    const { colors } = useTheme()
    const { accepting, saving } = useAccepting()
    if (accepting === null) return null

    const tone = accepting? 'accent' : 'danger'
    return (
        <Pressable onPress={() => changeAccepting(!accepting)}
                   disabled={saving}
                   hitSlop={8}
                   accessibilityRole="switch"
                   accessibilityLabel="Accept new orders"
                   accessibilityState={{ checked: accepting, busy: saving }}
                   style={({ pressed }) => [styles.status, {
                       backgroundColor: accepting? colors.accentSoft : colors.dangerSoft,
                       opacity: pressed || saving? 0.6 : 1
                   }]}>
            <View style={[styles.dot, { backgroundColor: accepting? colors.accent : colors.dangerText }]}/>
            <Text variant="label" tone={tone}>{accepting? 'Open' : 'Paused'}</Text>
        </Pressable>
    )
}

/** Anything that would stop orders from being seen or printed. */
function Notices() {

    const { accepting } = useAccepting()
    const connected = useConnected()
    const problem = useOrders(state => state.problem)
    const unprinted = usePrintProblem()

    const notices = [
        (!connected || problem) &&
            <Notice key="connection" icon="wifi-off" tone="gold" title="Can't reach the server" text="New orders won't show up until it's back. Trying again..."/>,
        accepting === false &&
            <Notice key="paused" icon="pause" title="New orders are paused" text="Customers can't order." action={{ title: 'Resume', onPress: () => changeAccepting(true) }}/>,
        unprinted &&
            <Notice key="printer" icon="printer-alert" title={`Order #${unprinted.order.id} didn't print`} text={unprinted.message} action={{ title: 'Try again', onPress: printNewArrivals }}/>
    ].filter(Boolean)

    return notices.length > 0 && <View style={styles.notices}>{notices}</View>
}

/**
 * All four lists stay in place, so that changing from one to another is immediate. The ones that
 * aren't being looked at are made once there's time, one by one so that a tap isn't kept waiting.
 */
function Lists() {

    const chosen = useChosenList()
    const [made, setMade] = useState(0)

    useEffect(() => {
        if (made === STATUSES.length) return
        const soon = requestIdleCallback(() => setMade(made + 1))
        return () => cancelIdleCallback(soon)
    }, [made])

    return STATUSES.map(({ status, icon, name }, i) => (i < made || status === chosen) && (
        <View key={status} style={status === chosen? styles.fill : styles.hidden}>
            <List status={status} icon={icon} name={name}/>
        </View>
    ))
}

const keyOf = order => String(order.id)
const renderOrder = ({ item }) => <OrderCard order={item}/>

function List({ status, icon, name }) {

    const orders = useOrders(({ lists }) => lists[status])
    const loaded = useOrders(state => state.loaded)
    const problem = useOrders(state => state.problem)
    const refreshControl = usePullToRefresh(checkForOrders)

    return (
        <FlatList data={orders}
                  keyExtractor={keyOf}
                  renderItem={renderOrder}
                  refreshControl={refreshControl}
                  initialNumToRender={4}
                  maxToRenderPerBatch={3}
                  windowSize={21} // enough for a whole day, so that scrolling has nothing to make
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={orders.length > 0? listContent : styles.empty}
                  ListEmptyComponent={loaded?
                      <Empty icon={icon} title={`No orders ${name}`} text={status === 'PENDING'? 'New ones show up here by themselves.' : undefined}/> :
                      problem?
                          <Empty icon="wifi-off" tone="gold" title="Couldn't load the orders" text={problem}/> :
                          <Loading text="Loading today's orders"/>}/>
    )
}

const styles = StyleSheet.create({
    fill: { flex: 1 },
    hidden: { display: 'none' },
    empty: { flexGrow: 1, justifyContent: 'center' },
    notices: { gap: 8, paddingTop: GUTTER, paddingHorizontal: GUTTER },
    status: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36, paddingHorizontal: 14, borderRadius: 18 },
    dot: { width: 9, height: 9, borderRadius: 5 }
})
