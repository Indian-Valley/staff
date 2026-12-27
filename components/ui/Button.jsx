import Icon from '@/components/ui/Icon'
import Text from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeContext'
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native'

/**
 * variant: primary (the main action on a screen), soft (secondary), danger, plain (text only), or
 * onFill for one that sits on a coloured page.
 */
export default function Button({
                                   title, onPress, icon, variant = 'primary', small = false,
                                   loading = false, disabled = false, style, ...props
                               }) {
    const { colors } = useTheme()

    const [color, backgroundColor] = {
        primary: [colors.linkText, colors.link],
        soft: [colors.accent, colors.accentSoft],
        danger: [colors.dangerText, colors.dangerSoft],
        plain: [colors.accent, 'transparent'],
        onFill: ['#24401A', '#F4F7F0']
    }[variant]

    const inactive = disabled || loading

    return (
        <Pressable onPress={onPress}
                   disabled={inactive}
                   accessibilityRole="button"
                   accessibilityLabel={title}
                   accessibilityState={{ disabled: inactive, busy: loading }}
                   {...props}
                   style={({ pressed }) => [
                       styles.button,
                       small && styles.small,
                       { backgroundColor, opacity: disabled? 0.45 : pressed? 0.7 : 1 },
                       style
                   ]}>
            {loading? <ActivityIndicator color={color}/> : (<>
                {icon && <Icon name={icon} size={small? 18 : 21} color={color}/>}
                <Text numberOfLines={1} style={[styles.title, small && styles.smallTitle, { color }]}>{title}</Text>
            </>)}
        </Pressable>
    )
}

/** A round button holding only an icon. `label` is read out by screen readers. */
export function IconButton({ name, label, onPress, tone = 'soft', size = 40, disabled = false, style, ...props }) {
    const { colors } = useTheme()

    const [color, backgroundColor] = {
        soft: [colors.accent, colors.accentSoft],
        plain: [colors.muted, colors.field]
    }[tone]

    return (
        <Pressable onPress={onPress}
                   disabled={disabled}
                   hitSlop={Math.max(0, (48 - size) / 2)}
                   accessibilityRole="button"
                   accessibilityLabel={label}
                   accessibilityState={{ disabled }}
                   {...props}
                   style={({ pressed }) => [
                       styles.round,
                       { width: size, height: size, borderRadius: size / 2, backgroundColor, opacity: disabled? 0.35 : pressed? 0.6 : 1 },
                       style
                   ]}>
            <Icon name={name} size={Math.round(size * 0.55)} color={color}/>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    button: {
        minHeight: 52,
        borderRadius: 26,
        paddingHorizontal: 24,
        paddingVertical: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8
    },
    small: { minHeight: 42, borderRadius: 21, paddingHorizontal: 16, paddingVertical: 6 },
    title: { fontSize: 16, lineHeight: 22, fontWeight: '700', flexShrink: 1 },
    smallTitle: { fontSize: 15, lineHeight: 20 },
    round: { alignItems: 'center', justifyContent: 'center' }
})
