import React, { useEffect } from 'react'
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Badge } from "@rneui/themed";
import { colors } from '@/constants/colors';


export default function TabBarButton({ label, isFocused, onPress, onLongPress, tabBarIcon, tabBarBadge, tabBarBadgeStyle }) {

    const scale = useSharedValue(0)

    useEffect(() => {
        scale.value = withSpring(
            isFocused ? 1 : 0,
            { duration: 300 }
        )
    }, [scale, isFocused]);

    const animatedTextStyle = useAnimatedStyle(() => {
        const opacity = interpolate(scale.value, [0, 1], [1, 0])
        return { opacity }
    })

    const animatedIconStyle = useAnimatedStyle(() => {
        const scaleValue = interpolate(scale.value, [0, 1], [1, 1.3])
        const top = interpolate(scale.value, [0, 1], [0, 8])

        return { transform: [{ scale: scaleValue }], top }
    })

    return (
        <TouchableOpacity
            onPress={onPress}
            onLongPress={onLongPress}
            activeOpacity={0.7}
            style={styles.button}>

            <View style={styles.inner}>
                <Animated.View style={animatedIconStyle}>
                    {tabBarIcon({ color: isFocused ? colors.primary : colors.textMuted })}
                </Animated.View>

                <Animated.Text
                    style={[
                        styles.label,
                        { color: isFocused ? colors.primary : colors.textMuted },
                        isFocused && styles.labelFocused,
                        animatedTextStyle
                    ]}>
                    {label}
                </Animated.Text>

                {tabBarBadge ? (
                    <Badge
                        badgeStyle={tabBarBadgeStyle}
                        value={tabBarBadge}
                        containerStyle={styles.badge}
                        textStyle={{ fontWeight: 'bold' }}
                    />
                ) : null}
            </View>
        </TouchableOpacity>
    )
}

const styles = StyleSheet.create({
    button: {
        flex: 1,
    },
    inner: {
        alignItems: 'center',
        marginHorizontal: 8,
        borderRadius: 16,
    },
    label: {
        textAlign: 'center',
        fontSize: 11,
        paddingVertical: 2,
        fontWeight: '500',
    },
    labelFocused: {
        fontWeight: '700',
    },
    badge: {
        position: 'absolute',
        right: 0,
        top: 0,
    },
})