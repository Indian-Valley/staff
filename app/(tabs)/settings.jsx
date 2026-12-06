import React, { useState, useCallback, useEffect } from 'react'
import {
    Alert,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { Icon } from '@rneui/themed'
import { useRouter } from 'expo-router'
import { colors } from '@/constants/colors'
import { supabase } from '@/lib/supabase'

function SettingsGroup({ title, children, delay = 0 }) {
    return (
        <View>
            <Text style={styles.groupTitle}>{title}</Text>
            <View style={styles.groupCard}>
                {children}
            </View>
        </View>
    )
}

function SettingsRow({ icon, iconColor = colors.textSecondary, iconBg, label, subtitle, onPress, rightElement, isLast = false }) {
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

export default function SettingsScreen() {
    const router = useRouter()
    const [acceptOrders, setAcceptOrders] = useState(true)
    const [soundEnabled, setSoundEnabled] = useState(true)
    const [autoPrint, setAutoPrint] = useState(false)
    const [staffEmail, setStaffEmail] = useState('')

    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => setStaffEmail(data?.session?.user?.email ?? ''))
    }, [])

    // Signing out ends the saved session on this device; the root layout then shows the sign-in screen.
    const handleSignOut = useCallback(() => {
        Alert.alert(
            'Sign Out',
            'This till will stop receiving orders until someone signs in again.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Sign Out',
                    style: 'destructive',
                    onPress: async () => {
                        const { error } = await supabase.auth.signOut()
                        if (error) Alert.alert('Sign out failed', error.message)
                    }
                },
            ]
        )
    }, [])

    const handleToggleAcceptOrders = useCallback((value) => {
        if (!value) {
            Alert.alert(
                'Pause Orders',
                'Are you sure you want to stop accepting new orders?',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Pause', style: 'destructive', onPress: () => setAcceptOrders(false) },
                ]
            )
        } else {
            setAcceptOrders(true)
        }
    }, [])

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar style="dark" />
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}>

                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Settings</Text>
                    <Text style={styles.headerSubtitle}>Manage your preferences</Text>
                </View>

                {/* Store Status */}
                <SettingsGroup title="Store" delay={0}>
                    <SettingsRow
                        icon="storefront"
                        iconColor={acceptOrders ? colors.success : colors.danger}
                        label="Accept Orders"
                        subtitle={acceptOrders ? 'Store is accepting orders' : 'Store is paused'}
                        rightElement={
                            <Switch
                                value={acceptOrders}
                                onValueChange={handleToggleAcceptOrders}
                                trackColor={{ false: colors.border, true: colors.success + '60' }}
                                thumbColor={acceptOrders ? colors.success : colors.textMuted}
                            />
                        }
                        isLast
                    />
                </SettingsGroup>

                {/* Notifications & Sounds */}
                <SettingsGroup title="Notifications" delay={60}>
                    <SettingsRow
                        icon="notifications-active"
                        iconColor={colors.statusPreparing}
                        label="Order Sounds"
                        subtitle="Play sound on new orders"
                        rightElement={
                            <Switch
                                value={soundEnabled}
                                onValueChange={setSoundEnabled}
                                trackColor={{ false: colors.border, true: colors.statusPreparing + '60' }}
                                thumbColor={soundEnabled ? colors.statusPreparing : colors.textMuted}
                            />
                        }
                    />
                    <SettingsRow
                        icon="print"
                        iconColor={colors.info}
                        label="Auto Print"
                        subtitle="Automatically print new orders"
                        rightElement={
                            <Switch
                                value={autoPrint}
                                onValueChange={setAutoPrint}
                                trackColor={{ false: colors.border, true: colors.info + '60' }}
                                thumbColor={autoPrint ? colors.info : colors.textMuted}
                            />
                        }
                        isLast
                    />
                </SettingsGroup>

                {/* Printer */}
                <SettingsGroup title="Printer" delay={120}>
                    <SettingsRow
                        icon="print"
                        iconColor={colors.primary}
                        label="Printer Status"
                        subtitle="Check connection"
                        onPress={() => Alert.alert('Printer', 'Printer is connected and ready.')}
                    />
                    <SettingsRow
                        icon="receipt-long"
                        iconColor={colors.statusWaiting}
                        label="Test Print"
                        subtitle="Print a test receipt"
                        onPress={() => Alert.alert('Test Print', 'Sending test print...')}
                        isLast
                    />
                </SettingsGroup>

                {/* Account */}
                <SettingsGroup title="Account">
                    <SettingsRow
                        icon="logout"
                        iconColor={colors.danger}
                        label="Sign Out"
                        subtitle={staffEmail ? `Signed in as ${staffEmail}` : undefined}
                        onPress={handleSignOut}
                        isLast
                    />
                </SettingsGroup>

                {/* About */}
                <SettingsGroup title="About" delay={180}>
                    <SettingsRow
                        icon="info-outline"
                        iconColor={colors.textSecondary}
                        label="App Version"
                        subtitle="1.0.0"
                        rightElement={
                            <View style={styles.versionBadge}>
                                <Text style={styles.versionText}>v1.0.0</Text>
                            </View>
                        }
                    />
                    <SettingsRow
                        icon="help-outline"
                        iconColor={colors.info}
                        label="Support"
                        subtitle="Get help"
                        onPress={() => {}}
                        isLast
                    />
                </SettingsGroup>

                <View style={{ height: 40 }} />
            </ScrollView>
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    scrollContent: {
        paddingBottom: 20,
    },

    // Header
    header: {
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 16,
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

    // Groups
    group: {
        marginHorizontal: 16,
        marginBottom: 20,
    },
    groupTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.textMuted,
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        marginBottom: 8,
        marginLeft: 4,
    },
    groupCard: {
        backgroundColor: colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
    },

    // Row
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
    versionBadge: {
        backgroundColor: colors.borderLight,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    versionText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.textMuted,
    },
})