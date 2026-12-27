import Icon from '@/components/ui/Icon'
import { useOrders } from '@/lib/orders'
import { useTheme } from '@/theme/ThemeContext'
import { useEffect, useState } from 'react'
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

/** The app's tabs. A tab's `tabBarIcon` is the name of its icon. */
export default function TabBar({ state, descriptors, emitter, navigateToTab }) {

    const { colors } = useTheme()
    const insets = useSafeAreaInsets()

    return (
        <View accessibilityRole="tablist"
              style={[styles.bar, { backgroundColor: colors.card, borderColor: colors.hairline, paddingBottom: insets.bottom + 6 }]}>
            {state.routes.map((route, i) => {
                const { options } = descriptors[route.key]
                const isFocused = state.index === i

                const onPress = () => {
                    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
                    if (!isFocused && !event.defaultPrevented) navigateToTab(route.key)
                }

                return <TabButton key={route.name}
                                  label={options.title}
                                  icon={options.tabBarIcon}
                                  isFocused={isFocused}
                                  counts={options.tabBarBadge}
                                  onPress={onPress}/>
            })}
        </View>
    )
}

/** The chosen tab's icon grows and takes over from its label. */
function TabButton({ label, icon, isFocused, counts, onPress }) {

    const { colors } = useTheme()
    const [focus] = useState(() => new Animated.Value(isFocused? 1 : 0))

    useEffect(() => {
        Animated.spring(focus, { toValue: isFocused? 1 : 0, speed: 24, bounciness: 6, useNativeDriver: true }).start()
    }, [focus, isFocused])

    const between = (from, to) => focus.interpolate({ inputRange: [0, 1], outputRange: [from, to] })
    const color = isFocused? colors.accent : colors.text

    return (
        <Pressable onPress={onPress}
                   accessibilityRole="tab"
                   accessibilityLabel={label}
                   accessibilityState={{ selected: isFocused }}
                   style={styles.button}>
            <Animated.View style={[styles.icon, { transform: [{ translateY: between(0, 10) }, { scale: between(1, 1.5) }] }]}>
                <Icon name={icon} size={24} color={color}/>
                {counts && <ToPrepare/>}
            </Animated.View>
            <Animated.Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.label, { color, opacity: between(1, 0) }]}>
                {label}
            </Animated.Text>
        </Pressable>
    )
}

/** How many orders are still to be made. */
function ToPrepare() {
    const { colors } = useTheme()
    const count = useOrders(({ lists }) => lists.PENDING.length)
    if (count === 0) return null
    return (
        <View style={[styles.badge, { backgroundColor: colors.link, borderColor: colors.card }]}>
            <Text maxFontSizeMultiplier={1} style={styles.badgeText}>{count}</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    bar: { flexDirection: 'row', justifyContent: 'center', borderTopWidth: 1, paddingTop: 8 },
    button: { flex: 1, maxWidth: 140, alignItems: 'center', gap: 4 },
    icon: { width: 60, height: 30, alignItems: 'center', justifyContent: 'center' },
    label: { fontSize: 12, lineHeight: 16 },
    badge: {
        position: 'absolute',
        top: -3,
        left: 34,
        minWidth: 19,
        height: 19,
        borderRadius: 10,
        borderWidth: 2,
        paddingHorizontal: 3,
        alignItems: 'center',
        justifyContent: 'center'
    },
    badgeText: { color: '#fff', fontSize: 10, lineHeight: 13, fontWeight: '800', includeFontPadding: false }
})
