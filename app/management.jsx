import ApiManager from '@/apiManager/apiManager'
import OrderCard from '@/components/OrderCard'
import { colors } from '@/constants/colors'
import { choosePrintCopies } from '@/lib/choosePrintCopies'
import { addDays, splitWeek, startOfDay, startOfWeek, summarise } from '@/lib/orderStats'
import { printOrderReceipt } from '@/services/sunmiPrinter'
import DateTimePicker from '@react-native-community/datetimepicker'
import { Icon } from '@rneui/themed'
import { useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Alert, FlatList, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

const TABS = [
    { key: 'day', label: 'Day' },
    { key: 'week', label: 'Week' },
    { key: 'open', label: 'Open Orders' }
]
const BULK_CLOSE_SIZE = 500 // the server's limit per request

// Written out so dates look the same whatever language the device is set to.
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const money = (value) => `£${value.toFixed(2)}`
const shortDate = (date) => `${date.getDate()} ${MONTHS[date.getMonth()]}`
const longDate = (date) => `${DAYS[date.getDay()].slice(0, 3)} ${shortDate(date)} ${date.getFullYear()}`
const timeOf = (date) => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`

// Loads whenever `request` changes, ignoring replies to a request that has since been replaced.
function useOrders(request) {
    const [state, setState] = useState({ orders: null, error: null })
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        let cancelled = false
        setState({ orders: null, error: null })
        request().then(res => {
            if (!res.success) throw new Error(res.error)
            if (!cancelled) setState({ orders: res.data, error: null })
        }).catch(error => {
            console.log('Failed to load orders', error)
            if (!cancelled) setState({ orders: null, error })
        })
        return () => { cancelled = true }
    }, [request, attempt])

    return { ...state, reload: useCallback(() => setAttempt(current => current + 1), []) }
}

function Loading({ error, onRetry }) {
    if (!error) return <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }}/>
    return (
        <View style={styles.empty}>
            <Text style={styles.emptyText}>Couldn't load orders. Check the connection.</Text>
            <TouchableOpacity onPress={onRetry} style={styles.retryButton}>
                <Text style={styles.retryText}>Try again</Text>
            </TouchableOpacity>
        </View>
    )
}

function DateNavigator({ label, onPrevious, onNext, onPressLabel }) {
    return (
        <View style={styles.dateNav}>
            <TouchableOpacity onPress={onPrevious} hitSlop={8} accessibilityLabel="Previous" style={styles.dateArrow}>
                <Icon name="chevron-left" type="material" size={28} color={colors.primary}/>
            </TouchableOpacity>
            <TouchableOpacity onPress={onPressLabel} accessibilityLabel="Choose date" style={styles.dateLabel}>
                <Icon name="event" type="material" size={18} color={colors.primary}/>
                <Text style={styles.dateText}>{label}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onNext} disabled={!onNext} hitSlop={8} accessibilityLabel="Next"
                              style={[styles.dateArrow, !onNext && { opacity: 0.3 }]}>
                <Icon name="chevron-right" type="material" size={28} color={colors.primary}/>
            </TouchableOpacity>
        </View>
    )
}

function Stat({ label, value, detail }) {
    return (
        <View style={styles.stat}>
            <Text style={styles.statLabel}>{label}</Text>
            <Text style={styles.statValue}>{value}</Text>
            {detail? <Text style={styles.statDetail}>{detail}</Text> : null}
        </View>
    )
}

const countLabel = (count) => `${count} order${count === 1? '' : 's'}`

function Summary({ stats }) {
    return (
        <>
            <View style={styles.revenueCard}>
                <Text style={styles.revenueLabel}>Revenue</Text>
                <Text style={styles.revenueValue}>{money(stats.total)}</Text>
                <Text style={styles.revenueLabel}>{countLabel(stats.count)} · {money(stats.average)} average</Text>
            </View>
            <View style={styles.statGrid}>
                <Stat label="Cash" value={money(stats.cash.total)} detail={countLabel(stats.cash.count)}/>
                <Stat label="Card" value={money(stats.card.total)} detail={countLabel(stats.card.count)}/>
                <Stat label="Delivery" value={money(stats.delivery.total)} detail={countLabel(stats.delivery.count)}/>
                <Stat label="Collection" value={money(stats.collection.total)} detail={countLabel(stats.collection.count)}/>
                <Stat label="Discounts" value={money(stats.discounts)}/>
                <Stat label="Points used" value={money(stats.pointsRedeemed)}/>
            </View>
        </>
    )
}

function TopItems({ items }) {
    if (items.length === 0) return null
    return (
        <View style={styles.card}>
            <Text style={styles.cardTitle}>Most ordered</Text>
            {items.slice(0, 10).map(item => (
                <View key={item.name} style={styles.itemRow}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <Text style={styles.itemQuantity}>{item.quantity}</Text>
                </View>
            ))}
        </View>
    )
}

function OrderRow({ order, onPress, showDate = false, selected }) {
    const placed = new Date(order.created_at)
    return (
        <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.orderRow}
                          accessibilityState={selected === undefined? undefined : { checked: selected }}>
            {selected !== undefined && (
                <Icon name={selected? 'check-box' : 'check-box-outline-blank'} type="material" size={26}
                      color={selected? colors.primary : colors.textMuted}/>
            )}
            <View style={{ flex: 1 }}>
                <Text style={styles.orderName} numberOfLines={1}>#{order.id} {order.customer_name}</Text>
                <Text style={styles.orderDetail}>
                    {showDate? `${longDate(placed)} ` : ''}{timeOf(placed)} · {order.is_delivery? 'Delivery' : 'Collection'} · {order.payment_method}
                </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.orderName}>{money(order.total_price)}</Text>
                <Text style={[styles.orderDetail, order.status !== 'COMPLETED' && { color: colors.statusPreparing, fontWeight: '700' }]}>
                    {order.status}
                </Text>
            </View>
        </TouchableOpacity>
    )
}

function DayTab({ day, setDay }) {
    const [picking, setPicking] = useState(false)
    const [search, setSearch] = useState('')
    const [openId, setOpenId] = useState(null)

    const { orders, error, reload } = useOrders(useCallback(() => ApiManager.getOrdersBetween(day, addDays(day, 1)), [day]))
    const stats = useMemo(() => orders && summarise(orders), [orders])
    const isToday = day >= startOfDay(new Date())

    const matches = useMemo(() => {
        const text = search.trim().toLowerCase().replace(/^#/, '')
        return (orders ?? []).filter(order => String(order.id).includes(text) || order.customer_name.toLowerCase().includes(text))
    }, [orders, search])

    const print = (order, address, customer) => {
        choosePrintCopies(`Print order #${order.id}`, async (copies) => {
            try {
                await printOrderReceipt(order, address, customer, copies)
            } catch (printError) {
                Alert.alert('Printing failed', printError?.message ?? String(printError))
            }
        })
    }

    return (
        <>
            <DateNavigator label={longDate(day)}
                           onPrevious={() => setDay(addDays(day, -1))}
                           onNext={isToday? undefined : () => setDay(addDays(day, 1))}
                           onPressLabel={() => setPicking(true)}/>
            {picking && (
                <DateTimePicker value={day} mode="date" maximumDate={new Date()}
                                onChange={(event, date) => {
                                    setPicking(false)
                                    if (event.type === 'set' && date) setDay(startOfDay(date))
                                }}/>
            )}
            {!orders? <Loading error={error} onRetry={reload}/> : (
                <FlatList data={matches}
                          keyExtractor={order => String(order.id)}
                          contentContainerStyle={styles.content}
                          keyboardShouldPersistTaps="handled"
                          ListHeaderComponent={
                              <>
                                  <Summary stats={stats}/>
                                  <TopItems items={stats.topItems}/>
                                  <Text style={styles.sectionTitle}>Orders</Text>
                                  <TextInput value={search} onChangeText={setSearch}
                                             placeholder="Search by name or order number"
                                             placeholderTextColor={colors.textMuted}
                                             style={styles.search}/>
                              </>
                          }
                          ListEmptyComponent={<Text style={styles.emptyText}>{orders.length === 0? 'No orders on this day' : 'No matching orders'}</Text>}
                          renderItem={({ item }) => item.id === openId?
                              <OrderCard order={item} isActive onPress={() => setOpenId(null)}
                                         updateStatusPressed={null} printPressed={print}/> :
                              <OrderRow order={item} onPress={() => setOpenId(item.id)}/>}
                />
            )}
        </>
    )
}

function WeekTab({ week, setWeek, onOpenDay }) {
    const [picking, setPicking] = useState(false)
    const { orders, error, reload } = useOrders(useCallback(() => ApiManager.getOrdersBetween(week, addDays(week, 7)), [week]))

    const stats = useMemo(() => orders && summarise(orders), [orders])
    const days = useMemo(() => orders && splitWeek(orders, week).map(day => ({ ...day, stats: summarise(day.orders) })), [orders, week])
    const busiest = days? Math.max(...days.map(day => day.stats.total)) : 0
    const today = startOfDay(new Date())
    const isThisWeek = week >= startOfWeek(today)
    const sunday = addDays(week, 6)

    return (
        <>
            <DateNavigator label={`${shortDate(week)} – ${shortDate(sunday)} ${sunday.getFullYear()}`}
                           onPrevious={() => setWeek(addDays(week, -7))}
                           onNext={isThisWeek? undefined : () => setWeek(addDays(week, 7))}
                           onPressLabel={() => setPicking(true)}/>
            {picking && (
                <DateTimePicker value={week} mode="date" maximumDate={new Date()}
                                onChange={(event, date) => {
                                    setPicking(false)
                                    if (event.type === 'set' && date) setWeek(startOfWeek(date))
                                }}/>
            )}
            {!orders? <Loading error={error} onRetry={reload}/> : (
                <ScrollView contentContainerStyle={styles.content}>
                    <Summary stats={stats}/>
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>By day</Text>
                        {days.map(({ date, stats: dayStats }) => (
                            <TouchableOpacity key={date.toISOString()} disabled={date > today}
                                              onPress={() => onOpenDay(date)} style={styles.dayRow}>
                                <Text style={styles.dayName}>{DAYS[date.getDay()].slice(0, 3)} {date.getDate()}</Text>
                                <View style={styles.barTrack}>
                                    <View style={[styles.bar, { width: `${busiest > 0? dayStats.total / busiest * 100 : 0}%` }]}/>
                                </View>
                                <View style={styles.dayTotals}>
                                    <Text style={styles.orderName}>{money(dayStats.total)}</Text>
                                    <Text style={styles.orderDetail}>{countLabel(dayStats.count)}</Text>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                    <TopItems items={stats.topItems}/>
                </ScrollView>
            )}
        </>
    )
}

// Orders from before today that nobody marked as done.
function OpenOrdersTab() {
    const { orders, error, reload } = useOrders(useCallback(() => ApiManager.getOpenOrders(startOfDay(new Date())), []))
    const [unticked, setUnticked] = useState(new Set())
    const [closing, setClosing] = useState(false)

    useEffect(() => setUnticked(new Set()), [orders])

    if (!orders) return <Loading error={error} onRetry={reload}/>
    if (orders.length === 0) {
        return (
            <View style={styles.empty}>
                <Icon name="check-circle" type="material" size={48} color={colors.success}/>
                <Text style={styles.emptyText}>No unfinished orders from previous days</Text>
            </View>
        )
    }

    const chosen = orders.filter(order => !unticked.has(order.id))
    const allTicked = unticked.size === 0

    const toggle = (id) => setUnticked(current => {
        const next = new Set(current)
        if (!next.delete(id)) next.add(id)
        return next
    })

    const close = async () => {
        setClosing(true)
        try {
            for (let i = 0; i < chosen.length; i += BULK_CLOSE_SIZE) {
                const res = await ApiManager.bulkCloseOrders(chosen.slice(i, i + BULK_CLOSE_SIZE).map(order => order.id))
                if (!res.success) throw new Error(res.error)
            }
        } catch (closeError) {
            Alert.alert('Not all orders were closed', closeError?.message ?? String(closeError))
        } finally {
            setClosing(false)
            reload()
        }
    }

    const confirmClose = () => Alert.alert(
        `Close ${countLabel(chosen.length)}?`,
        'They will be marked as completed. Customers are not notified.',
        [{ text: 'Cancel', style: 'cancel' }, { text: 'Close orders', onPress: close }]
    )

    return (
        <>
            <TouchableOpacity onPress={() => setUnticked(allTicked? new Set(orders.map(order => order.id)) : new Set())}
                              style={styles.selectAll}>
                <Text style={styles.emptyText}>{countLabel(orders.length)} not completed</Text>
                <Text style={styles.retryText}>{allTicked? 'Untick all' : 'Tick all'}</Text>
            </TouchableOpacity>
            <FlatList data={orders}
                      keyExtractor={order => String(order.id)}
                      contentContainerStyle={styles.content}
                      renderItem={({ item }) => (
                          <OrderRow order={item} showDate selected={!unticked.has(item.id)} onPress={() => toggle(item.id)}/>
                      )}/>
            <TouchableOpacity onPress={confirmClose} disabled={closing || chosen.length === 0}
                              style={[styles.closeButton, (closing || chosen.length === 0) && { opacity: 0.4 }]}>
                <Text style={styles.closeText}>{closing? 'Closing...' : `Close ${countLabel(chosen.length)}`}</Text>
            </TouchableOpacity>
        </>
    )
}

export default function ManagementScreen() {
    const router = useRouter()
    const [tab, setTab] = useState('day')
    const [day, setDay] = useState(() => addDays(new Date(), -1))
    const [week, setWeek] = useState(() => startOfWeek(new Date()))

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar style="dark"/>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} hitSlop={12} accessibilityLabel="Back">
                    <Icon name="arrow-back" type="material" size={26} color={colors.text}/>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Management</Text>
            </View>

            <View style={styles.tabs}>
                {TABS.map(({ key, label }) => (
                    <TouchableOpacity key={key} onPress={() => setTab(key)} style={[styles.tab, tab === key && styles.tabActive]}>
                        <Text style={[styles.tabText, tab === key && styles.tabTextActive]}>{label}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {tab === 'day' && <DayTab day={day} setDay={setDay}/>}
            {tab === 'week' && <WeekTab week={week} setWeek={setWeek}
                                        onOpenDay={(date) => { setDay(date); setTab('day') }}/>}
            {tab === 'open' && <OpenOrdersTab/>}
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 10 },
    headerTitle: { fontSize: 24, fontWeight: '800', color: colors.text },

    tabs: { flexDirection: 'row', marginHorizontal: 16, padding: 4, borderRadius: 12, backgroundColor: colors.border },
    tab: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
    tabActive: { backgroundColor: colors.primary },
    tabText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
    tabTextActive: { color: colors.textOnPrimary },

    dateNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
    dateArrow: { padding: 6 },
    dateLabel: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8 },
    dateText: { fontSize: 17, fontWeight: '700', color: colors.text },

    content: { paddingHorizontal: 16, paddingBottom: 32, gap: 10 },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 14, marginBottom: 8 },

    revenueCard: { padding: 18, borderRadius: 18, backgroundColor: colors.primary },
    revenueLabel: { fontSize: 14, color: colors.textOnPrimary, opacity: 0.85 },
    revenueValue: { fontSize: 34, fontWeight: '800', color: colors.textOnPrimary },
    statGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8, marginTop: 10 },
    stat: { width: '48.8%', padding: 12, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    statLabel: { fontSize: 13, color: colors.textSecondary },
    statValue: { fontSize: 19, fontWeight: '700', color: colors.text },
    statDetail: { fontSize: 12, color: colors.textMuted },

    card: { marginTop: 10, padding: 14, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 6 },
    itemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, gap: 12 },
    itemName: { flex: 1, fontSize: 15, color: colors.text },
    itemQuantity: { fontSize: 15, fontWeight: '700', color: colors.primary },

    dayRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
    dayName: { width: 52, fontSize: 14, fontWeight: '600', color: colors.text },
    barTrack: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: colors.borderLight },
    bar: { height: 10, borderRadius: 5, backgroundColor: colors.primaryLight },
    dayTotals: { width: 88, alignItems: 'flex-end' },

    search: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, fontSize: 15, color: colors.text, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    orderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    orderName: { fontSize: 15, fontWeight: '700', color: colors.text },
    orderDetail: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },

    empty: { alignItems: 'center', gap: 14, marginTop: 60, paddingHorizontal: 24 },
    emptyText: { fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
    retryButton: { padding: 10 },
    retryText: { fontSize: 15, fontWeight: '700', color: colors.primary },

    selectAll: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14 },
    closeButton: { margin: 16, paddingVertical: 18, borderRadius: 14, alignItems: 'center', backgroundColor: colors.primary },
    closeText: { fontSize: 17, fontWeight: '700', color: colors.textOnPrimary }
})
