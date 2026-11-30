import React from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors } from "@/constants/colors";

export default function LoadingButton({ buttonStyle = "", text, onPress, loading = false, active = true }) {

    return (
        loading ? (
            <View style={[styles.loadingContainer, buttonStyle && {}]}>
                <ActivityIndicator size='large' color={colors.primary} />
            </View>
        ) : (
            <TouchableOpacity
                onPress={active ? onPress : () => {}}
                activeOpacity={0.8}
                style={[
                    styles.button,
                    !active && styles.buttonDisabled,
                ]}>
                <Text style={styles.buttonText}>{text}</Text>
            </TouchableOpacity>
        )
    )
}

const styles = StyleSheet.create({
    loadingContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        borderRadius: 14,
        marginVertical: 8,
        paddingVertical: 16,
    },
    button: {
        backgroundColor: colors.primary,
        paddingVertical: 16,
        borderRadius: 14,
        marginVertical: 8,
        alignItems: 'center',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    buttonDisabled: {
        backgroundColor: colors.textMuted,
        shadowOpacity: 0,
    },
    buttonText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 16,
    },
})