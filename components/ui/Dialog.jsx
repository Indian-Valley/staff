import Button from '@/components/ui/Button'
import { IconTile } from '@/components/ui/Icon'
import Overlay from '@/components/ui/Overlay'
import Text from '@/components/ui/Text'
import { closeDialog, useDialog } from '@/lib/dialog'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

/** Shows what showDialog() was given. There's one of these for the whole app, in the root layout. */
export default function Dialogs() {

    const dialog = useDialog()
    const insets = useSafeAreaInsets()
    if (!dialog) return null

    const { key, icon, tone, title, text, actions = [{ title: 'OK' }] } = dialog

    return (
        <Overlay key={key} label={title} onClosed={closeDialog}>
            {close => (
                <View style={[styles.content, { paddingBottom: insets.bottom + 20 }]}>
                    {icon && <IconTile name={icon} tone={tone} size={60}/>}
                    <View style={styles.words}>
                        <Text variant="title" center accessibilityRole="header">{title}</Text>
                        {text && <Text tone="muted" center>{text}</Text>}
                    </View>
                    <View style={styles.actions}>
                        {actions.map(({ title, icon, variant, onPress }) => (
                            <Button key={title}
                                    title={title}
                                    icon={icon}
                                    variant={variant}
                                    onPress={() => close(onPress)}/>
                        ))}
                    </View>
                </View>
            )}
        </Overlay>
    )
}

const styles = StyleSheet.create({
    content: { alignItems: 'center', gap: 18, paddingTop: 28, paddingHorizontal: 24 },
    words: { gap: 6, maxWidth: 320 },
    actions: { alignSelf: 'stretch', gap: 10, marginTop: 4 }
})
