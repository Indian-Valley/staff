import Button from '@/components/ui/Button'
import { IconTile } from '@/components/ui/Icon'
import Text from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeContext'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

/** What to show when there's nothing to list. `action`: { title, onPress, icon }. */
export function Empty({ icon, tone, title, text, action }) {
    return (
        <View style={styles.block}>
            <IconTile name={icon} tone={tone} size={64}/>
            <View style={styles.words}>
                <Text variant="heading" center>{title}</Text>
                {text && <Text tone="muted" center>{text}</Text>}
            </View>
            {action && <Button small {...action}/>}
        </View>
    )
}

export function Loading({ text }) {
    const { colors } = useTheme()
    return (
        <View style={styles.block} accessibilityRole="progressbar" accessibilityLabel={text ?? 'Loading'}>
            <ActivityIndicator size="large" color={colors.accent}/>
            {text && <Text variant="small">{text}</Text>}
        </View>
    )
}

/** Something staff should know about. `action`: { title, onPress }. */
export function Notice({ icon, tone = 'danger', title, text, action }) {
    const { colors } = useTheme()
    return (
        <View accessibilityRole="alert" style={[styles.notice, { backgroundColor: tone === 'danger'? colors.dangerSoft : colors.goldSoft }]}>
            <IconTile name={icon} tone={tone} size={36}/>
            <View style={styles.fill}>
                <Text variant="label">{title}</Text>
                {text && <Text variant="small">{text}</Text>}
            </View>
            {action && <Button small variant={tone === 'danger'? 'danger' : 'soft'} {...action}/>}
        </View>
    )
}

const styles = StyleSheet.create({
    fill: { flex: 1 },
    block: { alignItems: 'center', justifyContent: 'center', gap: 16, paddingVertical: 48, paddingHorizontal: 24 },
    words: { gap: 4, maxWidth: 300 },
    notice: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16 }
})
