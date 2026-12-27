import AboveKeyboard from '@/components/ui/AboveKeyboard'
import Header from '@/components/ui/Header'
import { useTheme } from '@/theme/ThemeContext'
import { ScrollView, StyleSheet, View } from 'react-native'

export const GUTTER = 12

/** What a scrolling list needs to line up with the content of a Screen. */
export const listContent = { padding: GUTTER, paddingBottom: 32, gap: GUTTER, width: '100%', maxWidth: 640, alignSelf: 'center' }

/** A standard page: a header, then scrolling content. The header props (title, hasBack, right...) are passed on to it. */
export default function Screen({ refreshControl, children, ...header }) {
    return (
        <Page {...header}>
            <AboveKeyboard gap={8} style={styles.fill}>
                <ScrollView refreshControl={refreshControl}
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={styles.content}>
                    {children}
                </ScrollView>
            </AboveKeyboard>
        </Page>
    )
}

/** A page whose content does its own scrolling. */
export function Page({ children, ...header }) {
    const { colors } = useTheme()
    return (
        <View style={[styles.fill, { backgroundColor: colors.background }]}>
            <Header {...header}/>
            {children}
        </View>
    )
}

const styles = StyleSheet.create({
    fill: { flex: 1 },
    content: { ...listContent, gap: 20 }
})
