import { IconTile } from '@/components/ui/Icon'
import Text from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeContext'
import { StyleSheet, View } from 'react-native'

/** A rounded surface. Pass `title` for a heading row, with an `icon` if it needs one. */
export default function Card({ icon, tone, title, subtitle, style, children }) {
    const { cardStyle } = useTheme()

    return (
        <View style={[cardStyle, styles.card, style]}>
            {title && (
                <View style={styles.header}>
                    {icon && <IconTile name={icon} tone={tone}/>}
                    <View style={styles.titles}>
                        <Text variant="heading" accessibilityRole="header">{title}</Text>
                        {subtitle && <Text variant="small">{subtitle}</Text>}
                    </View>
                </View>
            )}
            {children}
        </View>
    )
}

/** A thin line between rows. */
export function Hairline({ inset = 16, style }) {
    const { colors } = useTheme()
    return <View style={[{ height: 1, marginHorizontal: inset, backgroundColor: colors.hairline }, style]}/>
}

const styles = StyleSheet.create({
    card: { padding: 16, gap: 14 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    titles: { flex: 1, gap: 1 }
})
