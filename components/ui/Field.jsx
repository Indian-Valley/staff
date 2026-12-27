import Icon from '@/components/ui/Icon'
import Text from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeContext'
import { useState } from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'

/**
 * A text box with its label above it. Accepts every TextInput prop. Password boxes
 * (secureTextEntry) get a button to show what's been typed, `onClear` adds one to empty the box,
 * and with `maxLength` it says how many letters have been used.
 */
export default function Field({ ref, label, icon, error, style, multiline, secureTextEntry, onClear, maxLength, ...props }) {

    const { colors } = useTheme()
    const [focused, setFocused] = useState(false)
    const [hidden, setHidden] = useState(true)

    return (
        <View style={[styles.field, style]}>
            {label && (
                <View style={styles.above}>
                    <Text variant="label">{label}</Text>
                    {maxLength && <Text variant="small">{props.value.length}/{maxLength}</Text>}
                </View>
            )}

            <View style={[styles.box, multiline && styles.multiline, {
                backgroundColor: colors.field,
                borderColor: error? colors.dangerText : focused? colors.accent : colors.hairline
            }]}>
                {icon && <Icon name={icon} size={20} color={focused? colors.accent : colors.muted}/>}
                <TextInput ref={ref}
                           accessibilityLabel={label ?? props.placeholder}
                           placeholderTextColor={colors.muted}
                           maxFontSizeMultiplier={1.3}
                           {...props}
                           maxLength={maxLength}
                           multiline={multiline}
                           secureTextEntry={secureTextEntry && hidden}
                           onFocus={() => setFocused(true)}
                           onBlur={() => setFocused(false)}
                           style={[styles.input, multiline && styles.multilineInput, { color: colors.text }]}/>
                {onClear && props.value !== '' && (
                    <Pressable onPress={onClear} hitSlop={12} accessibilityRole="button" accessibilityLabel="Clear">
                        <Icon name="close-circle" size={20} color={colors.muted}/>
                    </Pressable>
                )}
                {secureTextEntry && (
                    <Pressable onPress={() => setHidden(!hidden)}
                               hitSlop={12}
                               accessibilityRole="button"
                               accessibilityLabel={hidden? 'Show password' : 'Hide password'}>
                        <Icon name={hidden? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.muted}/>
                    </Pressable>
                )}
            </View>

            {error && <Text variant="small" tone="danger" style={styles.error}>{error}</Text>}
        </View>
    )
}

const styles = StyleSheet.create({
    field: { gap: 6 },
    above: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: 4 },
    box: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: 50,
        borderRadius: 14,
        borderWidth: 1,
        paddingHorizontal: 14
    },
    multiline: { alignItems: 'flex-start', paddingVertical: 4 },
    input: { flex: 1, fontSize: 16, paddingVertical: 12 },
    multilineInput: { minHeight: 110, textAlignVertical: 'top', lineHeight: 22, paddingTop: 10 },
    error: { marginLeft: 4 }
})
