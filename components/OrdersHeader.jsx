import React from 'react'
import {  StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Icon } from '@rneui/themed'
import { colors } from '@/constants/colors'

export default function OrdersHeader({ orderCount, onRefresh }) {

    const handleRefresh = () => {
        onRefresh()
    }

    return (
        <View style={styles.header}>
            <View>
                <Text style={styles.headerTitle}>Orders</Text>
                <Text style={styles.headerSubtitle}>{orderCount} total today</Text>
            </View>
            <TouchableOpacity
                onPress={handleRefresh}
                activeOpacity={0.7}
                style={styles.refreshButton}>
                <View >
                    <Icon name="refresh" size={22} color={colors.primary} />
                </View>
            </TouchableOpacity>
        </View>
    )
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 12,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '800',
        color: colors.text,
        letterSpacing: -0.5,
    },
    headerSubtitle: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: 2,
    },
    refreshButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.primary + '12',
        alignItems: 'center',
        justifyContent: 'center',
    },
})
