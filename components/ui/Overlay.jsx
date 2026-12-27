import { useTheme } from '@/theme/ThemeContext'
import { useEffect, useRef, useState } from 'react'
import { Animated, BackHandler, Easing, Keyboard, Pressable, StyleSheet } from 'react-native'

const RISES = 60

/**
 * A panel that comes up from the bottom, over everything on the page. A plain view rather than a
 * Modal, whose content collapses to nothing on the Sunmi.
 *
 * `children` is given a `close` function to call from its buttons, with something to do afterwards if
 * there is anything. Tapping beside the panel and going back close it too. `onClosed` is called when
 * it's out of sight, to take it away.
 */
export default function Overlay({ label, onClosed, style, children }) {

    const { colors } = useTheme()
    const [shown] = useState(() => new Animated.Value(0))
    const [closing, setClosing] = useState(false)
    const afterwards = useRef(null)

    const close = then => {
        afterwards.current = then
        setClosing(true)
    }

    useEffect(() => {
        Animated.timing(shown, {
            toValue: closing? 0 : 1,
            duration: closing? 140 : 220,
            easing: closing? Easing.linear : Easing.out(Easing.cubic),
            useNativeDriver: true
        }).start(() => {
            if (!closing) return
            onClosed()
            afterwards.current?.()
        })
    }, [closing])

    useEffect(() => {
        Keyboard.dismiss()
        const back = BackHandler.addEventListener('hardwareBackPress', () => {
            close()
            return true
        })
        return () => back.remove()
    }, [])

    return (
        <Animated.View pointerEvents={closing? 'none' : 'auto'} style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: shown }]}>
            <Pressable accessibilityLabel={`Close ${label}`} onPress={() => close()} style={StyleSheet.absoluteFill}/>
            <Animated.View accessibilityViewIsModal
                           style={[styles.panel, { backgroundColor: colors.card }, style, {
                               transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [RISES, 0] }) }]
                           }]}>
                {children(close)}
            </Animated.View>
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    backdrop: { justifyContent: 'flex-end', backgroundColor: 'rgba(8, 14, 8, 0.6)' },
    panel: { borderTopLeftRadius: 28, borderTopRightRadius: 28 }
})
