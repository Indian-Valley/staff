import Icon from '@/components/ui/Icon'
import Text from '@/components/ui/Text'
import { formatShortDate, formatTime, money } from '@/lib/format'
import { describeStatus, typeOf } from '@/lib/orderInfo'
import { useTheme } from '@/theme/ThemeContext'
import { memo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

/**
 * An order in a list of many. `ticked` (true or false) puts a box to tick in front of it, and
 * `showDate` says which day it's from, for a list of more than one day.
 */
function OrderLine({ order, showDate = false, ticked, onPress }) {

    const { cardStyle, colors } = useTheme()

    const placed = new Date(order.created_at)
    const status = describeStatus(order.status)
    const canTick = ticked !== undefined

    return (
        <Pressable onPress={() => onPress(order)}
                   accessibilityRole={canTick? 'checkbox' : 'button'}
                   accessibilityState={canTick? { checked: ticked } : undefined}
                   style={({ pressed }) => [cardStyle, styles.line, pressed && styles.pressed]}>
            {canTick && <Icon name={ticked? 'checkbox-marked' : 'checkbox-blank-outline'} size={26} color={ticked? colors.accent : colors.muted}/>}
            <View style={styles.fill}>
                <Text variant="label" numberOfLines={1}>{order.customer_name}</Text>
                <Text variant="small" numberOfLines={1}>
                    #{order.id} · {showDate? `${formatShortDate(placed)}, ${formatTime(placed)}` : `${formatTime(placed)} · ${typeOf(order).title}`}
                </Text>
            </View>
            <View style={styles.end}>
                <Text variant="label" style={styles.figures}>{money(order.total_price)}</Text>
                <Text variant="small" tone={status.tone}>{status.title}</Text>
            </View>
        </Pressable>
    )
}

export default memo(OrderLine)

const styles = StyleSheet.create({
    line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 16 },
    pressed: { opacity: 0.6 },
    fill: { flex: 1, gap: 1 },
    end: { alignItems: 'flex-end', gap: 1 },
    figures: { fontVariant: ['tabular-nums'] }
})
