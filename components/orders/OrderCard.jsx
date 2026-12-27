import OrderNotes from '@/components/orders/OrderNotes'
import Button from '@/components/ui/Button'
import { IconTile } from '@/components/ui/Icon'
import Text from '@/components/ui/Text'
import { count, money } from '@/lib/format'
import { dueTime, isPaid, itemCount, nextStep, typeOf } from '@/lib/orderInfo'
import { openOrder } from '@/lib/ordersView'
import { moveOn } from '@/services/orderActions'
import { useTheme } from '@/theme/ThemeContext'
import { memo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

/** One of today's orders, with a button for what happens to it next. Press it to see everything. */
function OrderCard({ order }) {

    const { cardStyle } = useTheme()

    const type = typeOf(order)
    const step = nextStep(order)
    const paid = isPaid(order)

    return (
        <Pressable onPress={() => openOrder(order)}
                   accessibilityHint="Shows the whole order"
                   style={({ pressed }) => [cardStyle, styles.card, pressed && styles.pressed]}>

            <View style={styles.line}>
                <IconTile name={type.icon} tone={type.tone} size={44}/>
                <View style={styles.fill}>
                    <Text variant="heading" numberOfLines={1}>{order.customer_name}</Text>
                    <Text variant="small" numberOfLines={1}>#{order.id} · {type.title} · {count(itemCount(order), 'item')}</Text>
                </View>
                <View style={styles.due}>
                    <Text variant="title" style={styles.figures}>{dueTime(order)}</Text>
                    <Text variant="eyebrow" tone={order.is_asap? 'accent' : 'muted'}>{order.is_asap? 'ASAP' : 'Due'}</Text>
                </View>
            </View>

            {order.notes && <OrderNotes text={order.notes} numberOfLines={2}/>}

            <View style={styles.line}>
                <View style={styles.fill}>
                    <Text variant="heading" style={styles.figures}>{money(order.total_price)}</Text>
                    <Text variant="small" tone={paid || !step? 'muted' : 'gold'}>{paid? 'Paid by card' : step? 'Cash to take' : 'Cash'}</Text>
                </View>
                {step && <Button small icon={step.icon} title={step.short} onPress={() => moveOn(order)}/>}
            </View>
        </Pressable>
    )
}

// An order that hasn't changed is still the same object, so its card isn't drawn again.
export default memo(OrderCard)

const styles = StyleSheet.create({
    card: { padding: 14, gap: 12 },
    pressed: { opacity: 0.7 },
    fill: { flex: 1 },
    line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    due: { alignItems: 'flex-end' },
    figures: { fontVariant: ['tabular-nums'] }
})
