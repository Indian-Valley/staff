import Card from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'
import Text from '@/components/ui/Text'
import { count, displayName, money } from '@/lib/format'
import { BRAND_GRADIENT } from '@/theme'
import { useTheme } from '@/theme/ThemeContext'
import { StyleSheet, View } from 'react-native'

// Totals, for the Summary and Reports pages. `stats` comes from summarise().

/** What was taken, and how much of it was cash and card. */
export function Takings({ title, stats }) {
    return (
        <View style={[styles.takings, { backgroundImage: BRAND_GRADIENT }]}>
            <View>
                <Text variant="label" tone="onFill">{title}</Text>
                <Text maxFontSizeMultiplier={1.1} tone="onFill" style={styles.total}>{money(stats.total)}</Text>
                <Text variant="small" tone="onFill">{count(stats.count, 'order')} · {money(stats.average)} on average</Text>
            </View>
            <View style={styles.methods}>
                <Method icon="cash" title="Cash" group={stats.cash}/>
                <View style={styles.divider}/>
                <Method icon="credit-card-outline" title="Card" group={stats.card}/>
            </View>
        </View>
    )
}

function Method({ icon, title, group }) {
    return (
        <View style={styles.method}>
            <Icon name={icon} color="#fff"/>
            <View style={styles.fill}>
                <Text variant="heading" tone="onFill" numberOfLines={1} style={styles.figures}>{money(group.total)}</Text>
                <Text variant="caption" tone="onFill">{title} · {group.count}</Text>
            </View>
        </View>
    )
}

/** Small totals, two to a row: [icon, title, amount, detail]. */
export function Totals({ totals }) {
    const { cardStyle, colors } = useTheme()
    return (
        <View style={styles.totals}>
            {totals.map(([icon, title, amount, detail]) => (
                <View key={title} style={[cardStyle, styles.small]}>
                    <View style={styles.smallTitle}>
                        <Icon name={icon} size={18} color={colors.accent}/>
                        <Text variant="small">{title}</Text>
                    </View>
                    <Text variant="title" numberOfLines={1} style={styles.figures}>{money(amount)}</Text>
                    {detail && <Text variant="caption">{detail}</Text>}
                </View>
            ))}
        </View>
    )
}

export const byType = ({ delivery, collection }) => [
    ['moped', 'Delivery', delivery.total, count(delivery.count, 'order')],
    ['shopping', 'Collection', collection.total, count(collection.count, 'order')]
]

export function MostOrdered({ items, limit }) {
    const { colors } = useTheme()
    if (items.length === 0) return null
    const most = items[0].quantity
    return (
        <Card title="Most ordered" icon="trophy-outline" tone="gold">
            <View style={styles.dishes}>
                {items.slice(0, limit).map(({ name, quantity }) => (
                    <View key={name} style={styles.dish}>
                        <View style={styles.dishName}>
                            <Text variant="label" numberOfLines={1} style={styles.fill}>{displayName(name)}</Text>
                            <Text variant="label" tone="accent" style={styles.figures}>{quantity}</Text>
                        </View>
                        <Bar part={quantity / most} background={colors.field}/>
                    </View>
                ))}
            </View>
        </Card>
    )
}

/** `part` is from 0 to 1. */
export function Bar({ part, background, style }) {
    const { colors } = useTheme()
    return (
        <View style={[styles.track, { backgroundColor: background }, style]}>
            <View style={[styles.bar, { width: `${part * 100}%`, backgroundColor: colors.accent }]}/>
        </View>
    )
}

const styles = StyleSheet.create({
    fill: { flex: 1 },
    figures: { fontVariant: ['tabular-nums'] },

    takings: { gap: 16, padding: 18, borderRadius: 24 },
    total: { fontSize: 38, lineHeight: 46, fontWeight: '800', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
    methods: { flexDirection: 'row', gap: 14, padding: 12, borderRadius: 16, backgroundColor: 'rgba(255, 255, 255, 0.14)' },
    method: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
    divider: { width: 1, backgroundColor: 'rgba(255, 255, 255, 0.25)' },

    totals: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    small: { flexBasis: '45%', flexGrow: 1, padding: 14, gap: 2 },
    smallTitle: { flexDirection: 'row', alignItems: 'center', gap: 6 },

    dishes: { gap: 10 },
    dish: { gap: 5 },
    dishName: { flexDirection: 'row', gap: 12 },
    track: { height: 6, borderRadius: 3, overflow: 'hidden' },
    bar: { height: 6, borderRadius: 3 }
})
