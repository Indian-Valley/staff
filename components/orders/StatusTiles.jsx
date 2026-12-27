import Icon from '@/components/ui/Icon'
import Text from '@/components/ui/Text'
import { STATUSES } from '@/lib/orderInfo'
import { useOrders } from '@/lib/orders'
import { showList, useChosenList } from '@/lib/ordersView'
import { useTheme } from '@/theme/ThemeContext'
import { memo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

/** The four lists, with how many orders are in each. */
export default function StatusTiles() {
    const chosen = useChosenList()
    return (
        <View accessibilityRole="tablist" style={styles.tiles}>
            {STATUSES.map(({ status, title, icon }) => (
                <Tile key={status} status={status} title={title} icon={icon} selected={status === chosen}/>
            ))}
        </View>
    )
}

const Tile = memo(function Tile({ status, title, icon, selected }) {

    const { colors } = useTheme()
    const count = useOrders(({ lists }) => lists[status].length)

    const color = selected? colors.linkText : count > 0? colors.text : colors.muted

    return (
        <Pressable onPress={() => showList(status)}
                   accessibilityRole="tab"
                   accessibilityLabel={`${title}, ${count}`}
                   accessibilityState={{ selected }}
                   style={[styles.tile, {
                       backgroundColor: selected? colors.link : colors.field,
                       borderColor: selected? colors.link : colors.hairline
                   }]}>
            <View style={styles.top}>
                <Icon name={icon} size={18} color={color}/>
                <Text variant="heading" maxFontSizeMultiplier={1.1} style={{ color }}>{count}</Text>
            </View>
            <Text variant="caption" numberOfLines={1} maxFontSizeMultiplier={1.1} style={[styles.title, { color }]}>{title}</Text>
        </Pressable>
    )
})

const styles = StyleSheet.create({
    tiles: { flexDirection: 'row', gap: 6, paddingBottom: 10 },
    tile: { flex: 1, alignItems: 'center', gap: 1, paddingVertical: 7, borderRadius: 14, borderWidth: 1 },
    top: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    title: { fontWeight: '600' }
})
