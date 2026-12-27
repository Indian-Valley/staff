import { useTheme } from '@/theme/ThemeContext'
import glyphs from '@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json'
import { Platform, StyleSheet, Text, View } from 'react-native'

// The expo-font plugin builds the font into the app (see app.json), so icons are there from the
// first frame. The package's own component loads it later, and takes three components per icon.
const FONT = Platform.select({ ios: 'Material Design Icons', default: 'MaterialCommunityIcons' })

/** One icon family for the whole app: https://pictogrammers.com/library/mdi/ */
export default function Icon({ name, size = 22, color, style }) {
    const { colors } = useTheme()
    // An icon is a letter in a font, so screen readers would try to read it out.
    return (
        <Text allowFontScaling={false}
              accessibilityElementsHidden
              importantForAccessibility="no"
              style={[styles.icon, { fontSize: size, color: color ?? colors.text }, style]}>
            {String.fromCodePoint(glyphs[name] ?? glyphs['help'])}
        </Text>
    )
}

/** An icon on a soft rounded tile. `tone`: accent, gold, sky, danger or plain. */
export function IconTile({ name, tone = 'accent', size = 40, style }) {
    const { colors } = useTheme()
    const [color, backgroundColor] = tonesOf(colors)[tone]
    return (
        <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.3, backgroundColor }, style]}>
            <Icon name={name} size={Math.round(size * 0.52)} color={color}/>
        </View>
    )
}

/** The colour of what's on something soft, and of the soft thing itself. */
export const tonesOf = colors => ({
    accent: [colors.accent, colors.accentSoft],
    gold: [colors.gold, colors.goldSoft],
    sky: [colors.sky, colors.skySoft],
    danger: [colors.dangerText, colors.dangerSoft],
    plain: [colors.text, colors.field]
})

const styles = StyleSheet.create({
    icon: { fontFamily: FONT, includeFontPadding: false },
    tile: { alignItems: 'center', justifyContent: 'center' }
})
