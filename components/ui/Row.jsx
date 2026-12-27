import { Hairline } from '@/components/ui/Card'
import Icon, { IconTile } from '@/components/ui/Icon'
import Text from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeContext'
import { Children, Fragment } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

/**
 * One line in a card: an icon, a title and a subtitle. Rows that can be pressed get an arrow.
 * `right` replaces the arrow (`false` for none).
 */
export default function Row({ icon, tone, title, subtitle, right, onPress, disabled = false, ...props }) {

    const { colors } = useTheme()

    const content = (<>
        {icon && <IconTile name={icon} tone={tone}/>}
        <View style={styles.words}>
            <Text variant="label" tone={tone === 'danger'? 'danger' : undefined}>{title}</Text>
            {subtitle && <Text variant="small">{subtitle}</Text>}
        </View>
        {right ?? (onPress && <Icon name="chevron-right" color={colors.muted}/>)}
    </>)

    if (!onPress) return <View style={styles.row} {...props}>{content}</View>

    return (
        <Pressable onPress={onPress}
                   disabled={disabled}
                   accessibilityRole="button"
                   {...props}
                   style={({ pressed }) => [styles.row, { opacity: disabled? 0.45 : pressed? 0.55 : 1 }]}>
            {content}
        </Pressable>
    )
}

/** Puts a thin line between each of its children. */
export function Divided({ children }) {
    return Children.toArray(children).map((child, i) => (
        <Fragment key={child.key}>
            {i > 0 && <Hairline/>}
            {child}
        </Fragment>
    ))
}

/** A titled card holding a list of rows, as in a settings page. */
export function Group({ title, children }) {
    const { cardStyle } = useTheme()
    return (
        <View style={styles.group}>
            {title && <Text variant="eyebrow" accessibilityRole="header" style={styles.title}>{title}</Text>}
            <View style={cardStyle}><Divided>{children}</Divided></View>
        </View>
    )
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16, paddingVertical: 12 },
    words: { flex: 1, gap: 1 },
    group: { gap: 8 },
    title: { marginLeft: 4 }
})
