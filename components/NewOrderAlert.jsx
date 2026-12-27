import Icon from '@/components/ui/Icon'
import Text from '@/components/ui/Text'
import { count, money } from '@/lib/format'
import { dueTime, itemCount, typeOf } from '@/lib/orderInfo'
import { closeOrder, showList } from '@/lib/ordersView'
import { acknowledgeArrivals, useArrivals } from '@/services/live'
import { useTearOffPrompt } from '@/services/tearOff'
import { BRAND_GRADIENT } from '@/theme'
import { useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { Animated, BackHandler, Easing, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const MOST_LISTED = 4

/** Fills the screen when orders arrive, and stays (with the sound playing) until it's tapped. */
export default function NewOrderAlert() {
    const orders = useArrivals()
    return orders.length > 0 && <Alert orders={orders}/>
}

function Alert({ orders }) {

    const router = useRouter()
    const insets = useSafeAreaInsets()
    const covered = useTearOffPrompt() !== null
    const [shown] = useState(() => new Animated.Value(0))
    const [swing] = useState(() => new Animated.Value(0))

    const seeThem = () => {
        acknowledgeArrivals()
        closeOrder()
        showList('PENDING')
        router.dismissTo('/')
    }

    useEffect(() => {
        Animated.timing(shown, { toValue: 1, duration: 160, useNativeDriver: true }).start()
        const ringing = Animated.loop(Animated.timing(swing, { toValue: 1, duration: 1_100, easing: Easing.linear, useNativeDriver: true }))
        ringing.start()
        const back = BackHandler.addEventListener('hardwareBackPress', () => {
            seeThem()
            return true
        })
        return () => {
            ringing.stop()
            back.remove()
        }
    }, [])

    const rotate = swing.interpolate({ inputRange: [0, 0.1, 0.25, 0.4, 0.55, 0.7, 1], outputRange: ['0deg', '16deg', '-14deg', '10deg', '-6deg', '0deg', '0deg'] })
    const ring = {
        opacity: swing.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.4, 0] }),
        transform: [{ scale: swing.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] }) }]
    }

    return (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: shown }]}>
            {!covered && <StatusBar style="light"/>}
            <Pressable onPress={seeThem}
                       accessibilityRole="button"
                       accessibilityLabel={`${title(orders)} Tap to see.`}
                       style={[styles.page, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
                <View style={styles.middle}>
                    <View style={styles.bell}>
                        <Animated.View style={[styles.ring, ring]}/>
                        <Animated.View style={{ transform: [{ rotate }] }}>
                            <Icon name="bell-ring" size={64} color="#fff"/>
                        </Animated.View>
                    </View>
                    <Text variant="display" tone="onFill" center style={styles.title}>{title(orders)}</Text>
                    <View style={styles.orders}>
                        {orders.slice(0, MOST_LISTED).map(order => <Arrival key={order.id} order={order}/>)}
                        {orders.length > MOST_LISTED && <Text variant="label" tone="onFill" center>and {orders.length - MOST_LISTED} more</Text>}
                    </View>
                </View>
                <Text variant="label" tone="onFill" center>Tap anywhere to see {orders.length === 1? 'it' : 'them'}</Text>
            </Pressable>
        </Animated.View>
    )
}

const title = orders => orders.length === 1? 'New order!' : `${orders.length} new orders!`

function Arrival({ order }) {
    const type = typeOf(order)
    return (
        <View style={styles.order}>
            <Icon name={type.icon} size={30} color="#fff"/>
            <View style={styles.fill}>
                <Text variant="heading" tone="onFill" numberOfLines={1}>{order.customer_name}</Text>
                <Text variant="small" tone="onFill" numberOfLines={1}>{type.title} · {count(itemCount(order), 'item')} · {money(order.total_price)}</Text>
            </View>
            <View style={styles.due}>
                <Text variant="title" tone="onFill">{dueTime(order)}</Text>
                {order.is_asap && <Text variant="eyebrow" tone="onFill">ASAP</Text>}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    fill: { flex: 1 },
    page: { flex: 1, alignItems: 'center', paddingHorizontal: 14, backgroundImage: BRAND_GRADIENT },
    middle: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', gap: 20 },
    bell: { width: 128, height: 128, borderRadius: 64, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255, 255, 255, 0.18)' },
    ring: { position: 'absolute', width: 128, height: 128, borderRadius: 64, backgroundColor: '#fff' },
    title: { fontSize: 38, lineHeight: 48 },
    orders: { alignSelf: 'stretch', gap: 10 },
    order: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, backgroundColor: 'rgba(255, 255, 255, 0.16)' },
    due: { alignItems: 'flex-end' }
})
