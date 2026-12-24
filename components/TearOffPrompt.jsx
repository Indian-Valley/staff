import { colors } from '@/constants/colors'
import { confirmTornOff, useTearOffPrompt } from '@/services/tearOff'
import { Icon } from '@rneui/themed'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'

export default function TearOffPrompt() {
    const waiting = useTearOffPrompt()

    if (!waiting) return null

    // Covers every screen, including the new order alert, until staff tap the button. A plain view
    // rather than a Modal, whose content collapses to nothing on the Sunmi.
    return (
        <View style={styles.container}>
            <Icon name="receipt-long" type="material" size={72} color={colors.primary}/>
            <Text style={styles.title}>Tear off the receipt</Text>
            <Text style={styles.message}>{waiting.message}</Text>
            <TouchableOpacity onPress={confirmTornOff} accessibilityRole="button" style={styles.button}>
                <Text style={styles.buttonText}>Done, print next</Text>
            </TouchableOpacity>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 10,
        elevation: 10,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        gap: 16,
        backgroundColor: colors.background,
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
        color: colors.text,
        textAlign: 'center',
    },
    message: {
        fontSize: 18,
        color: colors.textSecondary,
        textAlign: 'center',
    },
    button: {
        alignSelf: 'stretch',
        marginTop: 24,
        paddingVertical: 28,
        borderRadius: 16,
        alignItems: 'center',
        backgroundColor: colors.primary,
    },
    buttonText: {
        fontSize: 22,
        fontWeight: '700',
        color: colors.textOnPrimary,
    },
})
