import { IconTile } from '@/components/ui/Icon'
import Text from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeContext'
import { useEffect, useState } from 'react'
import { Animated, Pressable, StyleSheet, View } from 'react-native'

/** A row with a switch at the end. Pressing anywhere on it changes it. */
export default function Toggle({ icon, tone, title, subtitle, value, onValueChange, disabled = false }) {
    return (
        <Pressable onPress={() => onValueChange(!value)}
                   disabled={disabled}
                   accessibilityRole="switch"
                   accessibilityLabel={title}
                   accessibilityState={{ checked: value, disabled }}
                   style={[styles.row, { opacity: disabled? 0.45 : 1 }]}>
            {icon && <IconTile name={icon} tone={tone}/>}
            <View style={styles.words}>
                <Text variant="label">{title}</Text>
                {subtitle && <Text variant="small">{subtitle}</Text>}
            </View>
            <Switch value={value}/>
        </Pressable>
    )
}

/** The same one the customer app draws. Android's own can hardly be seen on a light card while it's off. */
function Switch({ value }) {
    const { colors } = useTheme()
    const [position] = useState(() => new Animated.Value(value? 1 : 0))

    useEffect(() => {
        Animated.timing(position, { toValue: value? 1 : 0, duration: 160, useNativeDriver: true }).start()
    }, [position, value])

    // Colours can't be animated off the JavaScript thread, but fading one over another can.
    return (
        <View style={[styles.track, { backgroundColor: colors.switchOff }]}>
            <Animated.View style={[styles.on, { backgroundColor: colors.link, opacity: position }]}/>
            <Animated.View style={[styles.knob, { transform: [{ translateX: position.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }] }]}/>
        </View>
    )
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16, paddingVertical: 12 },
    words: { flex: 1, gap: 1 },
    track: { width: 50, height: 30, padding: 2, borderRadius: 15 },
    on: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: 15 },
    knob: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff' }
})
