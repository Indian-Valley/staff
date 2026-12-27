import { fonts } from '@/theme'
import { useTheme } from '@/theme/ThemeContext'
import { StyleSheet, Text as NativeText } from 'react-native'

const SOFT = ['small', 'caption', 'eyebrow']

/**
 * All text in the app. `variant` sets the size and weight; `tone` picks a theme colour
 * (muted, accent, gold, sky, danger, onFill) and defaults to normal text.
 */
export default function Text({ variant = 'body', tone, center = false, style, ...props }) {
    const { colors } = useTheme()

    const color = {
        text: colors.text,
        muted: colors.muted,
        accent: colors.accent,
        gold: colors.gold,
        sky: colors.sky,
        danger: colors.dangerText,
        onFill: colors.linkText
    }[tone ?? (SOFT.includes(variant)? 'muted' : 'text')]

    return <NativeText maxFontSizeMultiplier={1.3}
                       textBreakStrategy={center? 'balanced' : undefined}
                       {...props}
                       style={[styles[variant], { color }, center && styles.center, style]}/>
}

const styles = StyleSheet.create({
    display: { fontFamily: fonts.display, fontSize: 30, lineHeight: 38 },
    title: { fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: -0.2 },
    heading: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
    label: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
    body: { fontSize: 15, lineHeight: 22 },
    small: { fontSize: 14, lineHeight: 19 },
    caption: { fontSize: 12, lineHeight: 16 },
    eyebrow: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.9, textTransform: 'uppercase' },
    center: { textAlign: 'center' }
})
