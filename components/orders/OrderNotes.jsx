import Icon from '@/components/ui/Icon'
import Text from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeContext'
import { StyleSheet, View } from 'react-native'

/** What the customer wrote, where it won't be missed. */
export default function OrderNotes({ text, icon = 'message-alert-outline', numberOfLines }) {
    const { colors } = useTheme()
    return (
        <View style={[styles.notes, { backgroundColor: colors.goldSoft }]}>
            <Icon name={icon} size={20} color={colors.gold}/>
            <Text variant="label" numberOfLines={numberOfLines} style={styles.text}>{text.trim()}</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    notes: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: 14 },
    text: { flex: 1 }
})
