import Icon from '@/components/ui/Icon'
import Text from '@/components/ui/Text'
import { hideToast, pressToastAction, useToast } from '@/lib/toast'
import { useTheme } from '@/theme/ThemeContext'
import { useEffect, useState } from 'react'
import { Animated, Easing, Pressable, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const ABOVE_THE_TABS = 76

/** Shows what showToast() was given. There's one of these for the whole app, in the root layout. */
export default function Toasts() {
    const toast = useToast()
    return toast && <Toast key={toast.key} {...toast}/>
}

function Toast({ text, icon = 'check', tone, action }) {

    const { colors } = useTheme()
    const insets = useSafeAreaInsets()
    const [shown] = useState(() => new Animated.Value(0))

    useEffect(() => {
        Animated.timing(shown, { toValue: 1, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
    }, [])

    return (
        <Animated.View accessibilityRole="alert"
                       accessibilityLiveRegion="polite"
                       style={[styles.toast, {
                           bottom: insets.bottom + ABOVE_THE_TABS,
                           backgroundColor: tone === 'danger'? colors.danger : colors.toast,
                           opacity: shown,
                           transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }]
                       }]}>
            <Pressable onPress={hideToast} accessibilityHint="Closes this message" style={styles.message}>
                <Icon name={icon} size={22} color={tone === 'danger'? '#fff' : colors.toastAccent}/>
                <Text variant="label" style={[styles.text, { color: tone === 'danger'? '#fff' : colors.toastText }]}>{text}</Text>
            </Pressable>
            {action && (
                <Pressable onPress={pressToastAction}
                           accessibilityRole="button"
                           style={({ pressed }) => [styles.action, { opacity: pressed? 0.5 : 1 }]}>
                    <Text variant="heading" style={{ color: tone === 'danger'? '#fff' : colors.toastAccent }}>{action.title}</Text>
                </Pressable>
            )}
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    toast: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'stretch', borderRadius: 18 },
    message: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingLeft: 16, paddingRight: 12, paddingVertical: 10 },
    text: { flex: 1 },
    action: { justifyContent: 'center', paddingHorizontal: 20 }
})
