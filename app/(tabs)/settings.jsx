import React, { useState, useCallback, useEffect } from 'react'
import {
    Alert,
    Linking,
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
import { useFocusEffect, useRouter } from 'expo-router'
import ApiManager from '@/apiManager/apiManager'
import { colors } from '@/constants/colors'
import { MAX_COPIES, MIN_COPIES, updateSettings, useSettings } from '@/lib/settings'
import { choosePrintCopies } from '@/lib/choosePrintCopies'
import { supabase } from '@/lib/supabase'
import { getPrinterStatus, printTestReceipt } from '@/services/sunmiPrinter'

const SUPPORT_EMAIL = 'support@nexacommerce.co.uk'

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

function Stepper({ label, value, min, max, disabled, onChange }) {
    const button = (icon, action, next) => {
        const inactive = disabled || next < min || next > max
        return (
            <TouchableOpacity onPress={() => onChange(next)}
                              disabled={inactive}
                              hitSlop={8}
                              accessibilityRole="button"
                              accessibilityLabel={`${action} ${label}`}
                              style={[styles.stepperButton, inactive && { opacity: 0.35 }]}>
                <Icon name={icon} type="material" size={20} color={colors.info}/>
            </TouchableOpacity>
        )
    }

    return (
        <View style={styles.stepper}>
            {button('remove', 'Fewer', value - 1)}
            <Text style={[styles.stepperValue, disabled && { opacity: 0.35 }]}>{value}</Text>
            {button('add', 'More', value + 1)}
        </View>
    )
}

export default function SettingsScreen() {
    const router = useRouter()
    const [acceptOrders, setAcceptOrders] = useState(null) // null until loaded from the server
    const [savingAcceptOrders, setSavingAcceptOrders] = useState(false)
    const settings = useSettings()
    const [testPrinting, setTestPrinting] = useState(false)
    const [staffEmail, setStaffEmail] = useState('')

    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => setStaffEmail(data?.session?.user?.email ?? ''))
    }, [])

    // Shared by every till, so reload it whenever this screen is opened.
    useFocusEffect(useCallback(() => {
        let cancelled = false
        const load = async () => {
            try {
                const res = await ApiManager.getAppData()
                if (!res.success) throw new Error(res.error)
                const saved = res.data.find(item => item.data === 'Accepting Orders')
                if (!cancelled) setAcceptOrders(saved? Number(saved.value) !== 0 : true)
            } catch (error) {
                console.log('Failed to load whether orders are accepted', error)
                if (!cancelled) setAcceptOrders(null)
            }
        }
        load()
        return () => { cancelled = true }
    }, []))

    const saveAcceptOrders = useCallback(async (accepting) => {
        setSavingAcceptOrders(true)
        try {
            const res = await ApiManager.setAcceptingOrders(accepting)
            if (!res.success) throw new Error(res.error)
            setAcceptOrders(accepting)
        } catch (error) {
            console.log('Failed to change accepting orders', error)
            Alert.alert(
                accepting? 'Could not resume orders' : 'Could not pause orders',
                'Nothing has changed. Check the connection and try again.'
            )
        } finally {
            setSavingAcceptOrders(false)
        }
    }, [])

    const contactSupport = useCallback(async () => {
        try {
            await Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Indian Valley staff app support')}`)
        } catch {
            Alert.alert('Contact support', `Email us at ${SUPPORT_EMAIL}`)
        }
    }, [])

    const saveSetting = useCallback(async (changes) => {
        try {
            await updateSettings(changes)
        } catch (error) {
            Alert.alert('Setting not saved', error?.message ?? String(error))
        }
    }, [])

    const checkPrinter = useCallback(async () => {
        try {
            const { ready, description } = await getPrinterStatus()
            Alert.alert(ready? 'Printer ready' : 'Printer not ready', description)
        } catch (error) {
            Alert.alert('Printer not connected', error?.message ?? String(error))
        }
    }, [])

    const testPrint = useCallback(async (copies) => {
        setTestPrinting(true)
        try {
            await printTestReceipt(copies)
        } catch (error) {
            Alert.alert('Test print failed', error?.message ?? String(error))
        } finally {
            setTestPrinting(false)
        }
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
                    { text: 'Pause', style: 'destructive', onPress: () => saveAcceptOrders(false) },
                ]
            )
        } else {
            saveAcceptOrders(true)
        }
    }, [saveAcceptOrders])

    if (!settings) return <SafeAreaView style={styles.container}/>
    const { autoPrint, kitchenCopies, customerCopies, soundEnabled } = settings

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
                        iconColor={acceptOrders === null ? colors.textMuted : acceptOrders ? colors.success : colors.danger}
                        label="Accept Orders"
                        subtitle={savingAcceptOrders ? 'Saving...'
                            : acceptOrders === null ? 'Not available. Check the connection'
                            : acceptOrders ? 'Store is accepting orders' : 'Store is paused'}
                        rightElement={
                            <Switch
                                value={acceptOrders === true}
                                disabled={acceptOrders === null || savingAcceptOrders}
                                onValueChange={handleToggleAcceptOrders}
                                trackColor={{ false: colors.border, true: colors.success + '60' }}
                                thumbColor={acceptOrders ? colors.success : colors.textMuted}
                            />
                        }
                        isLast
                    />
                </SettingsGroup>

                {/* Management */}
                <SettingsGroup title="Management">
                    <SettingsRow
                        icon="insights"
                        iconColor={colors.primary}
                        label="Orders & Reports"
                        subtitle="Past orders, day and week summaries"
                        onPress={() => router.navigate('/management')}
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
                                onValueChange={value => saveSetting({ soundEnabled: value })}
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
                                onValueChange={value => saveSetting({ autoPrint: value })}
                                trackColor={{ false: colors.border, true: colors.info + '60' }}
                                thumbColor={autoPrint ? colors.info : colors.textMuted}
                            />
                        }
                    />
                    <SettingsRow
                        icon="restaurant"
                        iconColor={colors.info}
                        label="Kitchen Copies"
                        subtitle="Per new order"
                        rightElement={
                            <Stepper label="kitchen copies"
                                     value={kitchenCopies}
                                     min={MIN_COPIES}
                                     max={MAX_COPIES}
                                     disabled={!autoPrint}
                                     onChange={value => saveSetting({ kitchenCopies: value })}/>
                        }
                    />
                    <SettingsRow
                        icon="content-copy"
                        iconColor={colors.info}
                        label="Customer Copies"
                        subtitle="Per new order"
                        rightElement={
                            <Stepper label="customer copies"
                                     value={customerCopies}
                                     min={MIN_COPIES}
                                     max={MAX_COPIES}
                                     disabled={!autoPrint}
                                     onChange={value => saveSetting({ customerCopies: value })}/>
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
                        onPress={checkPrinter}
                    />
                    <SettingsRow
                        icon="receipt-long"
                        iconColor={colors.statusWaiting}
                        label="Test Print"
                        subtitle={testPrinting? 'Printing...' : 'Print a test receipt'}
                        onPress={testPrinting? undefined : () => choosePrintCopies('Test print', testPrint)}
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
                        subtitle={SUPPORT_EMAIL}
                        onPress={contactSupport}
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
    stepper: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    stepperButton: {
        width: 34,
        height: 34,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.info + '15',
    },
    stepperValue: {
        minWidth: 20,
        textAlign: 'center',
        fontSize: 17,
        fontWeight: '700',
        color: colors.text,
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