import { IconButton } from '@/components/ui/Button'
import Text from '@/components/ui/Text'
import { StyleSheet, View } from 'react-native'

/** − 2 + for changing how many of something. `name` is what's being counted, for screen readers. */
export default function Stepper({ value, name, min, max, disabled = false, onChange }) {
    return (
        <View style={styles.row}>
            <IconButton name="minus"
                        label={`Fewer ${name}`}
                        size={36}
                        disabled={disabled || value <= min}
                        onPress={() => onChange(value - 1)}/>
            <Text variant="heading" center accessibilityLabel={`${value} ${name}`} style={styles.value}>{value}</Text>
            <IconButton name="plus"
                        label={`More ${name}`}
                        size={36}
                        disabled={disabled || value >= max}
                        onPress={() => onChange(value + 1)}/>
        </View>
    )
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center' },
    value: { minWidth: 36, fontVariant: ['tabular-nums'] }
})
