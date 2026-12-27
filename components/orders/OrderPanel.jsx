import OrderNotes from '@/components/orders/OrderNotes'
import Button, { IconButton } from '@/components/ui/Button'
import { Hairline } from '@/components/ui/Card'
import Icon, { IconTile } from '@/components/ui/Icon'
import Overlay from '@/components/ui/Overlay'
import Text from '@/components/ui/Text'
import { count, displayName, formatTime, formatWeekday, money } from '@/lib/format'
import { addressLines, describeStatus, dueTime, inSections, isPaid, itemCount, nextStep, orderCosts, typeOf } from '@/lib/orderInfo'
import { useOrders } from '@/lib/orders'
import { closeOrder, useOpenedOrder } from '@/lib/ordersView'
import { showProblem } from '@/lib/toast'
import { askToCancel, askToPrint, moveOn } from '@/services/orderActions'
import { useTheme } from '@/theme/ThemeContext'
import { Linking, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

/** Everything about the order that has been opened, and what can be done with it. */
export default function OrderPanel() {

    const { height } = useWindowDimensions()
    const insets = useSafeAreaInsets()

    const opened = useOpenedOrder()
    // One from today can change while it's open. The others can only be looked at and printed.
    const latest = useOrders(({ orders }) => opened && orders.find(({ id }) => id === opened.id))
    if (!opened) return null

    return (
        <Overlay key={opened.id} label="the order" onClosed={closeOrder} style={{ maxHeight: height - insets.top - 16 }}>
            {close => <Details order={latest ?? opened} canChange={Boolean(latest)} close={close}/>}
        </Overlay>
    )
}

function Details({ order, canChange, close }) {

    const { colors } = useTheme()
    const insets = useSafeAreaInsets()

    const { address, customer } = order
    const type = typeOf(order)
    const step = canChange? nextStep(order) : null
    const placed = new Date(order.created_at)

    return (<>
        <View style={[styles.header, { borderBottomColor: colors.hairline }]}>
            <IconTile name={type.icon} tone={type.tone} size={44}/>
            <View style={styles.fill}>
                <Text variant="title" numberOfLines={1} accessibilityRole="header">{order.customer_name}</Text>
                <Text variant="small" numberOfLines={1}>
                    #{order.id} · {canChange? describeStatus(order.status).title : formatWeekday(placed)} · Placed {formatTime(placed)}
                </Text>
            </View>
            <IconButton name="close" label="Close" tone="plain" size={36} onPress={() => close()}/>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.content}>
            {order.notes && <OrderNotes text={order.notes}/>}

            <View style={styles.facts}>
                <Fact icon="clock-outline" title={`${order.is_asap? 'ASAP' : 'Due'} · ${dueTime(order)}`} text={type.title}/>
                {customer?.tel?
                    <Fact icon="phone" title={customer.tel} text="Tap to call" onPress={() => call(customer.tel)}/> :
                    <Fact icon="phone-off" title="No phone number"/>}
                {order.is_delivery && (address?
                    <Fact icon="map-marker" title={addressLines(address).join('\n')} text={address.delivery_notes}/> :
                    <Fact icon="map-marker-off" title="No address"/>)}
            </View>

            <View style={[styles.box, { backgroundColor: colors.field }]}>
                {inSections(order.items).map(({ title, items }, i) => (
                    <View key={i} style={styles.section}>
                        {title && <Text variant="eyebrow">{title}</Text>}
                        {items.map((item, j) => (
                            <View key={j} style={styles.item}>
                                <Text variant="heading" tone="accent" style={styles.quantity}>{item.quantity}×</Text>
                                <Text variant="label" style={styles.name}>{displayName(item.short_name ?? item.name)}</Text>
                                <Text variant="small" style={styles.price}>{money(item.price * item.quantity)}</Text>
                            </View>
                        ))}
                    </View>
                ))}
                <Hairline inset={0}/>
                <Text variant="small">{count(itemCount(order), 'item')}</Text>
            </View>

            <Costs order={order}/>
        </ScrollView>

        <View style={[styles.footer, { borderTopColor: colors.hairline, paddingBottom: insets.bottom + 12 }]}>
            {step && <Button title={step.title} icon={step.icon} onPress={() => close(() => moveOn(order))}/>}
            <View style={styles.buttons}>
                <Button small variant="soft" icon="printer" title="Print" style={styles.fill} onPress={() => askToPrint(order)}/>
                {canChange && (
                    <Button small variant="danger" icon="trash-can-outline" title="Cancel order" style={styles.fill} onPress={() => askToCancel(order, close)}/>
                )}
            </View>
        </View>
    </>)
}

const call = tel => Linking.openURL(`tel:${tel.replace(/\s/g, '')}`).catch(() => showProblem('This device can\'t make calls.'))

function Fact({ icon, title, text, onPress }) {
    const { colors } = useTheme()
    return (
        <Pressable onPress={onPress}
                   disabled={!onPress}
                   accessibilityRole={onPress? 'button' : undefined}
                   style={({ pressed }) => [styles.fact, pressed && styles.pressed]}>
            <Icon name={icon} size={22} color={onPress? colors.accent : colors.muted}/>
            <View style={styles.fill}>
                <Text variant="label" tone={onPress? 'accent' : 'text'}>{title}</Text>
                {text && <Text variant="small">{text}</Text>}
            </View>
        </Pressable>
    )
}

function Costs({ order }) {

    const { colors } = useTheme()
    const { costs, total } = orderCosts(order)
    const paid = isPaid(order)

    return (
        <View style={styles.costs}>
            {costs.map(([label, amount, takenOff]) => (
                <View key={label} style={styles.cost}>
                    <Text variant="small">{label}</Text>
                    <Text variant="small" tone={takenOff? 'accent' : 'text'} style={styles.figures}>{takenOff && '−'}{money(amount)}</Text>
                </View>
            ))}
            <View style={styles.cost}>
                <Text variant="heading">Total</Text>
                <Text variant="heading" style={styles.figures}>{money(total)}</Text>
            </View>
            <View style={[styles.payment, { backgroundColor: paid? colors.accentSoft : colors.goldSoft }]}>
                <Icon name={paid? 'credit-card-check-outline' : 'cash'} size={22} color={paid? colors.accent : colors.gold}/>
                <Text variant="label" tone={paid? 'accent' : 'gold'} style={styles.fill}>
                    {paid? 'Paid by card' : order.status === 'COMPLETED'? 'Cash' : `Take ${money(total)} in cash`}
                </Text>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    fill: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 1 },
    scroll: { flexGrow: 0, flexShrink: 1 },
    content: { padding: 16, gap: 16 },

    facts: { gap: 12 },
    fact: { flexDirection: 'row', gap: 12 },
    pressed: { opacity: 0.5 },

    box: { gap: 14, padding: 14, borderRadius: 16 },
    section: { gap: 8 },
    item: { flexDirection: 'row', gap: 8 },
    quantity: { minWidth: 30 },
    name: { flex: 1, paddingTop: 1 },
    price: { paddingTop: 2, fontVariant: ['tabular-nums'] },

    costs: { gap: 6 },
    cost: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
    figures: { fontVariant: ['tabular-nums'] },
    payment: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6, padding: 12, borderRadius: 14 },

    footer: { gap: 10, paddingTop: 12, paddingHorizontal: 16, borderTopWidth: 1 },
    buttons: { flexDirection: 'row', gap: 10 }
})
