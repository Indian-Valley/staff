import React from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Icon } from '@rneui/themed'
import { colors } from '@/constants/colors'

export default function SettingsRow({ icon, iconColor = colors.textSecondary, iconBg, label, subtitle, onPress, rightElement, isLast = false }) {
    return (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={onPress ? 0.6 : 1}
            style={[styles.row, !isLast && styles.rowBorder]}>
            <View style={[styles.rowIconBg, { backgroundColor: iconBg || iconColor + '15' }]}>
                <Icon name={icon} type="material" size={20} color={iconColor} />
            </View>
            <View style={styles.rowContent}>
                <Text style={styles.rowLabel}>{label}</Text>
                {subtitle && <Text style={styles.rowSubtitle}>{subtitle}</Text>}
            </View>
            {rightElement || (
                onPress && <Icon name="chevron-right" type="material" size={22} color={colors.textMuted} />
            )}
        </TouchableOpacity>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        gap: 14,
    },
    rowBorder: {
        borderBottomWidth: 1,
        borderBottomColor: colors.divider,
    },
    rowIconBg: {
        width: 38,
        height: 38,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    rowContent: {
        flex: 1,
    },
    rowLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    rowSubtitle: {
        fontSize: 13,
        color: colors.textMuted,
        marginTop: 1,
    },
})
