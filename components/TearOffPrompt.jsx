import { IconTile } from '@/components/ui/Icon'
import Text from '@/components/ui/Text'
import { confirmTornOff, useTearOffPrompt } from '@/services/tearOff'
import { useTheme } from '@/theme/ThemeContext'
import { useEffect } from 'react'
import { BackHandler, Pressable, StyleSheet, View } from 'react-native'

/** Covers everything, even the new order alert, until staff say they've torn off the last receipt. */
export default function TearOffPrompt() {
    const waiting = useTearOffPrompt()
    return waiting && <Prompt message={waiting.message}/>
}

function Prompt({ message }) {

    const { colors } = useTheme()

    // There's a receipt waiting, so it can't be closed without printing it.
    useEffect(() => {
        const back = BackHandler.addEventListener('hardwareBackPress', () => true)
        return () => back.remove()
    }, [])

    return (
        <View style={[StyleSheet.absoluteFill, styles.page, { backgroundColor: colors.background }]}>
            <IconTile name="receipt-text" size={104}/>
            <View style={styles.words}>
                <Text variant="display" center>Tear off the receipt</Text>
                <Text variant="heading" tone="muted" center>{message}</Text>
            </View>
            <Pressable onPress={confirmTornOff}
                       accessibilityRole="button"
                       style={({ pressed }) => [styles.button, { backgroundColor: colors.link, opacity: pressed? 0.7 : 1 }]}>
                <Text variant="title" tone="onFill">Done, print next</Text>
            </Pressable>
        </View>
    )
}

const styles = StyleSheet.create({
    page: { alignItems: 'center', justifyContent: 'center', gap: 28, padding: 24 },
    words: { gap: 8 },
    button: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', minHeight: 96, borderRadius: 28 }
})
