import { IconButton } from '@/components/ui/Button'
import Text from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeContext'
import { useRouter } from 'expo-router'
import { Image, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const LOGO = require('@/assets/images/logos/header.png')
const LOGO_DARK = require('@/assets/images/logos/header-dark.png')

/**
 * The bar across the top of every page. `logo` shows the restaurant's logo instead of a title, and
 * `below` adds something underneath.
 */
export default function Header({ title, logo = false, hasBack = false, right, below }) {

    const router = useRouter()
    const insets = useSafeAreaInsets()
    const { colors, dark } = useTheme()

    return (
        <View style={[styles.header, { paddingTop: insets.top, backgroundColor: colors.card, borderBottomColor: colors.hairline }]}>
            <View style={styles.row}>
                {logo? (
                    <View style={styles.fill}>
                        <Image source={dark? LOGO_DARK : LOGO} fadeDuration={0} accessibilityLabel="Indian Valley" style={styles.logo}/>
                    </View>
                ) : (<>
                    <View style={styles.side}>
                        {hasBack && <IconButton name="chevron-left" label="Back" onPress={router.back}/>}
                    </View>
                    <Text variant="heading" center numberOfLines={1} maxFontSizeMultiplier={1.2} accessibilityRole="header" style={styles.fill}>{title}</Text>
                </>)}
                <View style={!logo && [styles.side, styles.end]}>{right}</View>
            </View>
            {below}
        </View>
    )
}

const styles = StyleSheet.create({
    header: { borderBottomWidth: 1, paddingHorizontal: 12 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56 },
    fill: { flex: 1 },
    side: { width: 44 },
    end: { alignItems: 'flex-end' },
    logo: { width: 178, height: 27 }
})
