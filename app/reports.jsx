import ApiManager from '@/apiManager/apiManager'
import OrderLine from '@/components/orders/OrderLine'
import { Bar, byType, MostOrdered, Takings, Totals } from '@/components/orders/Stats'
import AboveKeyboard from '@/components/ui/AboveKeyboard'
import Button, { IconButton } from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { Segments } from '@/components/ui/Choice'
import { Empty, Loading } from '@/components/ui/Feedback'
import Field from '@/components/ui/Field'
import Icon from '@/components/ui/Icon'
import { GUTTER, listContent, Page } from '@/components/ui/Screen'
import Text from '@/components/ui/Text'
import { CANCEL, showDialog } from '@/lib/dialog'
import { count, formatDate, formatShortDate, formatWeekday, money } from '@/lib/format'
import { openOrder } from '@/lib/ordersView'
import { addDays, splitWeek, startOfDay, startOfWeek, summarise } from '@/lib/orderStats'
import { showProblem, showToast } from '@/lib/toast'
import { useTheme } from '@/theme/ThemeContext'
import DateTimePicker from '@react-native-community/datetimepicker'
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const VIEWS = [
    { key: 'day', title: 'Day' },
    { key: 'week', title: 'Week' },
    { key: 'open', title: 'Unfinished' }
]
const BULK_CLOSE_SIZE = 500 // the server's limit per request

export default function ReportsPage() {

    const insets = useSafeAreaInsets()
    const [view, setView] = useState('day')
    const [day, setDay] = useState(() => addDays(new Date(), -1))
    const [week, setWeek] = useState(() => startOfWeek(new Date()))

    const seeDay = date => {
        setDay(date)
        setView('day')
    }

    return (
        <Page hasBack title="Reports" below={<View style={styles.views}><Segments options={VIEWS} chosen={view} onChoose={setView}/></View>}>
            {view === 'open'? <Unfinished/> : (
                // There's no tab bar on this page to keep the lists clear of Android's buttons.
                <View style={[styles.fill, { paddingBottom: insets.bottom }]}>
                    {view === 'day'? <Day day={day} setDay={setDay}/> : <Week week={week} setWeek={setWeek} seeDay={seeDay}/>}
                </View>
            )}
        </Page>
    )
}

/**
 * Asks the server for orders whenever `ask` changes: { orders, problem, reload }. An answer to a
 * question that has since been replaced is ignored.
 */
function useAnswer(ask) {
    const [answer, setAnswer] = useState({ ask })
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        let replaced = false
        setAnswer({ ask })
        ask().then(
            orders => { if (!replaced) setAnswer({ ask, orders }) },
            error => { if (!replaced) setAnswer({ ask, problem: error.message }) }
        )
        return () => { replaced = true }
    }, [ask, attempt])

    const reload = useCallback(() => setAttempt(number => number + 1), [])
    return { ...(answer.ask === ask && answer), reload }
}

function Waiting({ problem, reload }) {
    if (!problem) return <Loading/>
    return <Empty icon="wifi-off" tone="gold" title="Couldn't load the orders" text={problem} action={{ title: 'Try again', icon: 'refresh', onPress: reload }}/>
}

// ── Day ──

const keyOf = order => String(order.id)
const renderOrder = ({ item }) => <OrderLine order={item} onPress={openOrder}/>

function Day({ day, setDay }) {

    const { orders, problem, reload } = useAnswer(useCallback(() => ApiManager.getOrdersBetween(day, addDays(day, 1)), [day]))
    const stats = useMemo(() => orders && summarise(orders), [orders])

    const [search, setSearch] = useState('')
    const wanted = useDeferredValue(search).trim().toLowerCase().replace(/^#/, '')
    const matches = useMemo(() => (
        (orders ?? []).filter(order => String(order.id).includes(wanted) || order.customer_name.toLowerCase().includes(wanted))
    ), [orders, wanted])

    const isToday = day >= startOfDay(new Date())

    return (<>
        <Dates label={formatDate(day)}
               value={day}
               onPrevious={() => setDay(addDays(day, -1))}
               onNext={isToday? undefined : () => setDay(addDays(day, 1))}
               onChoose={date => setDay(startOfDay(date))}/>
        {!orders? <Waiting problem={problem} reload={reload}/> : orders.length === 0? <Empty icon="calendar-blank" title="No orders on this day"/> : (
            <AboveKeyboard style={styles.fill}>
                <Field icon="magnify"
                       placeholder="Find a name or order number"
                       value={search}
                       onChangeText={setSearch}
                       onClear={() => setSearch('')}
                       autoCorrect={false}
                       returnKeyType="search"
                       style={styles.search}/>
                <FlatList data={matches}
                          keyExtractor={keyOf}
                          renderItem={renderOrder}
                          initialNumToRender={4}
                          maxToRenderPerBatch={6}
                          windowSize={7}
                          keyboardShouldPersistTaps="handled"
                          keyboardDismissMode="on-drag"
                          showsVerticalScrollIndicator={false}
                          contentContainerStyle={listContent}
                          ListHeaderComponent={wanted === '' && <DayStats stats={stats}/>}
                          ListEmptyComponent={<Empty icon="magnify" title="No matching orders"/>}/>
            </AboveKeyboard>
        )}
    </>)
}

const DayStats = ({ stats }) => (
    <View style={styles.overview}>
        <Takings title="Taken" stats={stats}/>
        <Totals totals={[
            ...byType(stats),
            stats.discounts > 0 && ['ticket-percent', 'Discounts', stats.discounts],
            stats.pointsRedeemed > 0 && ['star-circle', 'Points used', stats.pointsRedeemed]
        ].filter(Boolean)}/>
        <MostOrdered items={stats.topItems} limit={10}/>
    </View>
)

// ── Week ──

function Week({ week, setWeek, seeDay }) {

    const { colors } = useTheme()
    const { orders, problem, reload } = useAnswer(useCallback(() => ApiManager.getOrdersBetween(week, addDays(week, 7)), [week]))
    const stats = useMemo(() => orders && summarise(orders), [orders])
    const days = useMemo(() => orders && splitWeek(orders, week).map(({ date, orders }) => ({ date, ...summarise(orders) })), [orders, week])

    const today = startOfDay(new Date())
    const isThisWeek = week >= startOfWeek(today)

    return (<>
        <Dates label={`${formatShortDate(week)} – ${formatShortDate(addDays(week, 6))}`}
               value={week}
               onPrevious={() => setWeek(addDays(week, -7))}
               onNext={isThisWeek? undefined : () => setWeek(addDays(week, 7))}
               onChoose={date => setWeek(startOfWeek(date))}/>
        {!orders? <Waiting problem={problem} reload={reload}/> : orders.length === 0? <Empty icon="calendar-blank" title="No orders in this week"/> : (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={listContent}>
                <Takings title="Taken" stats={stats}/>
                <Card title="Day by day" icon="chart-bar">
                    <View>
                        {days.map(({ date, total, count: number }) => (
                            <Pressable key={date.getTime()}
                                       disabled={date > today}
                                       onPress={() => seeDay(date)}
                                       accessibilityRole="button"
                                       style={({ pressed }) => [styles.day, { opacity: date > today? 0.4 : pressed? 0.5 : 1 }]}>
                                <Text variant="label" style={styles.dayName}>{formatWeekday(date)}</Text>
                                <Bar part={total / Math.max(...days.map(day => day.total))} background={colors.field} style={styles.fill}/>
                                <View style={styles.dayTotal}>
                                    <Text variant="label" style={styles.figures}>{money(total)}</Text>
                                    <Text variant="caption">{count(number, 'order')}</Text>
                                </View>
                            </Pressable>
                        ))}
                    </View>
                </Card>
                <Totals totals={byType(stats)}/>
                <MostOrdered items={stats.topItems} limit={10}/>
            </ScrollView>
        )}
    </>)
}

/** Which day or week it is, with arrows to the ones beside it. Press it to choose from a calendar. */
function Dates({ label, value, onPrevious, onNext, onChoose }) {

    const { colors } = useTheme()
    const [choosing, setChoosing] = useState(false)

    return (
        <View style={styles.dates}>
            <IconButton name="chevron-left" label="Earlier" onPress={onPrevious}/>
            <Pressable onPress={() => setChoosing(true)}
                       accessibilityRole="button"
                       accessibilityHint="Opens a calendar"
                       style={({ pressed }) => [styles.date, { opacity: pressed? 0.5 : 1 }]}>
                <Icon name="calendar-month" size={20} color={colors.accent}/>
                <Text variant="heading">{label}</Text>
            </Pressable>
            <IconButton name="chevron-right" label="Later" onPress={onNext} disabled={!onNext}/>
            {choosing && (
                <DateTimePicker value={value}
                                mode="date"
                                maximumDate={new Date()}
                                onChange={(event, date) => {
                                    setChoosing(false)
                                    if (event.type === 'set' && date) onChoose(date)
                                }}/>
            )}
        </View>
    )
}

// ── Unfinished ──

/** Orders from before today that nobody marked as finished. */
function Unfinished() {

    const { colors } = useTheme()
    const insets = useSafeAreaInsets()

    const { orders, problem, reload } = useAnswer(useCallback(() => ApiManager.getOpenOrders(startOfDay(new Date())), []))
    const [unticked, setUnticked] = useState(new Set())
    const [closing, setClosing] = useState(false)

    useEffect(() => setUnticked(new Set()), [orders])

    const toggle = useCallback(({ id }) => setUnticked(before => {
        const after = new Set(before)
        if (!after.delete(id)) after.add(id)
        return after
    }), [])

    if (!orders) return <Waiting problem={problem} reload={reload}/>
    if (orders.length === 0) return <Empty icon="check-circle-outline" title="All finished" text="There are no unfinished orders from before today."/>

    const chosen = orders.filter(({ id }) => !unticked.has(id))
    const allTicked = unticked.size === 0

    const close = async () => {
        setClosing(true)
        try {
            for (let i = 0; i < chosen.length; i += BULK_CLOSE_SIZE) {
                await ApiManager.bulkCloseOrders(chosen.slice(i, i + BULK_CLOSE_SIZE).map(({ id }) => id))
            }
            showToast({ text: `${count(chosen.length, 'order')} closed` })
        } catch (error) {
            showProblem(`Not all of them were closed. ${error.message}`)
        } finally {
            setClosing(false)
            reload()
        }
    }

    const askToClose = () => showDialog({
        icon: 'check-all',
        title: `Close ${count(chosen.length, 'order')}?`,
        text: 'They will be marked as completed. Customers are not notified.',
        actions: [{ title: 'Close them', onPress: close }, CANCEL]
    })

    return (<>
        <FlatList data={orders}
                  extraData={unticked}
                  keyExtractor={keyOf}
                  renderItem={({ item }) => <OrderLine order={item} showDate ticked={!unticked.has(item.id)} onPress={toggle}/>}
                  maxToRenderPerBatch={6}
                  windowSize={7}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={listContent}
                  ListHeaderComponent={
                      <View style={styles.tickAll}>
                          <Text variant="small" style={styles.fill}>{count(orders.length, 'order')} from before today</Text>
                          <Button small variant="plain"
                                  title={allTicked? 'Untick all' : 'Tick all'}
                                  onPress={() => setUnticked(allTicked? new Set(orders.map(({ id }) => id)) : new Set())}/>
                      </View>
                  }/>
        <View style={[styles.footer, { backgroundColor: colors.card, borderTopColor: colors.hairline, paddingBottom: insets.bottom + 12 }]}>
            <Button title={`Close ${count(chosen.length, 'order')}`} icon="check-all" loading={closing} disabled={chosen.length === 0} onPress={askToClose}/>
        </View>
    </>)
}

const styles = StyleSheet.create({
    fill: { flex: 1 },
    figures: { fontVariant: ['tabular-nums'] },
    views: { paddingBottom: 12 },
    overview: { gap: 12 },
    search: { marginTop: 10, marginHorizontal: GUTTER },

    dates: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: GUTTER, paddingTop: 10 },
    date: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 40 },

    day: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
    dayName: { width: 56 },
    dayTotal: { width: 82, alignItems: 'flex-end' },

    tickAll: { flexDirection: 'row', alignItems: 'center', paddingLeft: 4 },
    footer: { paddingTop: 12, paddingHorizontal: GUTTER, borderTopWidth: 1 }
})
