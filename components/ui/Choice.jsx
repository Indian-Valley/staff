import Icon from '@/components/ui/Icon'
import Text from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeContext'
import { Pressable, StyleSheet, View } from 'react-native'

/**
 * One option out of a few, as a tile with an icon. Put them side by side in a row. `raised` is for
 * outside a card.
 */
export default function ChoiceTile({ icon, title, selected, raised = false, onPress }) {
    const { colors } = useTheme()
    return (
        <Pressable onPress={onPress}
                   accessibilityRole="radio"
                   accessibilityLabel={title}
                   accessibilityState={{ checked: selected }}
                   style={({ pressed }) => [styles.tile, {
                       backgroundColor: selected? colors.accentSoft : raised? colors.card : colors.field,
                       borderColor: selected? colors.accent : raised? colors.hairline : 'transparent',
                       opacity: pressed? 0.7 : 1
                   }]}>
            <View style={styles.top}>
                <Icon name={icon} size={26} color={selected? colors.accent : colors.muted}/>
                <Icon name={selected? 'check-circle' : 'circle-outline'} size={20} color={selected? colors.accent : colors.muted}/>
            </View>
            <Text variant="label" numberOfLines={1}>{title}</Text>
        </Pressable>
    )
}

/** Two or three views to switch between, side by side: [{ key, title }]. */
export function Segments({ options, chosen, onChoose }) {
    const { colors } = useTheme()
    return (
        <View accessibilityRole="tablist" style={[styles.segments, { backgroundColor: colors.field, borderColor: colors.hairline }]}>
            {options.map(({ key, title }) => {
                const selected = key === chosen
                return (
                    <Pressable key={key}
                               onPress={() => onChoose(key)}
                               accessibilityRole="tab"
                               accessibilityState={{ selected }}
                               style={[styles.segment, selected && { backgroundColor: colors.link }]}>
                        <Text variant="label" center numberOfLines={1} tone={selected? 'onFill' : 'text'}>{title}</Text>
                    </Pressable>
                )
            })}
        </View>
    )
}

const styles = StyleSheet.create({
    tile: { flex: 1, gap: 12, padding: 14, borderRadius: 18, borderWidth: 1.5 },
    top: { flexDirection: 'row', justifyContent: 'space-between' },
    segments: { flexDirection: 'row', padding: 3, borderRadius: 24, borderWidth: 1 },
    segment: { flex: 1, minHeight: 40, justifyContent: 'center', paddingHorizontal: 8, borderRadius: 20 }
})
