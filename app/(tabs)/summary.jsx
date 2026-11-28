import { colors } from '@/constants/colors'
import { Icon } from '@rneui/themed'
import { StatusBar } from 'expo-status-bar'
import React, { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import ApiManager from '../../apiManager/apiManager.js'

function StatCard({ icon, iconColor, label, value, bgColor, delay = 0 }) {
    return (
        <View className="flex-col items-center justify-center">
            <View style={[styles.statIconBg, { backgroundColor: bgColor }]}>
                <Icon name={icon} type="material" size={22} color={iconColor}/>
            </View>
            <View style={{ flex: 1 }}>
                <Text style={styles.statLabel}>{label}</Text>
                <Text style={styles.statValue}>{value}</Text>
            </View>
        </View>
    )
}

function RecentOrderRow({ order, index }) {
    const date = new Date(order.created_at)
    const timeStr = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
    const statusColors = {
        'PENDING': colors.statusPreparing,
        'DELIVERING': colors.statusDelivering,
        'READY TO COLLECT': colors.statusWaiting,
        'COMPLETED': colors.statusCompleted
    }
    const statusColor = statusColors[order.status] || colors.textMuted

    return (
        <View>
            <View style={styles.recentLeft}>
                <View style={[styles.recentIdBadge, { backgroundColor: colors.primaryDark }]}>
                    <Text style={styles.recentIdText}>#{order.id}</Text>
                </View>
                <View style={{ marginLeft: 12, flex: 1 }}>
                    <Text style={styles.recentName} numberOfLines={1}>{order.customer_name}</Text>
                    <Text style={styles.recentTime}>{timeStr} · {order.payment_method} · {order.is_delivery? 'Delivery' : 'Collection'}</Text>
                </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.recentPrice}>£{order.total_price.toFixed(2)}</Text>
                <View style={[styles.statusDot, { backgroundColor: statusColor }]}>
                    <Text style={styles.statusDotText}>{order.status}</Text>
                </View>
            </View>
        </View>
    )
}

export default function SummaryScreen() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)

    const fetchOrders = useCallback(async () => {
        try {
            const res = await ApiManager.getTodayOrders()
            if (res.success) {
                setOrders(res.data)
            }
        } catch (err) {
            console.log('Error fetching summary:', err)
        } finally {
            setLoading(false)
            setRefreshing(false)
        }
    }, [])

    useEffect(() => {
        fetchOrders()
    }, [])

    const onRefresh = useCallback(() => {
        setRefreshing(true)
        fetchOrders()
    }, [])

    const totalRevenue = orders.reduce((sum, o) => sum + (o.total_price || 0), 0)

    const pendingCount = orders.filter(o => o.status === 'PENDING').length
    const completedCount = orders.filter(o => o.status === 'COMPLETED').length
    const deliveryCount = orders.filter(o => o.is_delivery).length
    const collectionCount = orders.filter(o => !o.is_delivery).length

    const cashOrders = orders.filter(o => o.payment_method === 'CASH')
    const cashOrdersTotal = cashOrders.reduce((sum, o) => sum + (o.total_price || 0), 0)
    const cardOrders = orders.filter(o => o.payment_method === 'CARD')
    const cardOrdersTotal = cardOrders.reduce((sum, o) => sum + (o.total_price || 0), 0)

    const recentOrders = [...orders].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={colors.primary}/>
                </View>
            </SafeAreaView>
        )
    }

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar style="dark"/>
            <ScrollView showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scrollContent}
                        refreshControl={
                            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary}/>
                        }>

                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Summary</Text>
                    <Text style={styles.headerSubtitle}>Today's overview</Text>
                </View>

                {/* Revenue Card */}
                <View style={{ backgroundColor: colors.primary }} className="p-4 m-4 rounded-3xl">
                    <View style={styles.revenueTop}>
                        <View>
                            <Text style={styles.revenueLabel}>Today's Revenue</Text>
                            <Text style={styles.revenueValue}>£{totalRevenue.toFixed(2)}</Text>
                            <Text style={styles.revenueStatValue}>{orders.length} Orders today</Text>
                        </View>
                        <View style={styles.revenueIconBg}>
                            <Icon name="trending-up" type="material" size={28} color="#fff"/>
                        </View>
                    </View>

                    <View style={styles.revenueBottom}>
                        <View style={styles.revenueStat}>
                            <Text style={styles.revenueStatLabel}>{cashOrders.length}x Cash Orders</Text>
                            <Text style={styles.revenueStatValue}>£{cashOrdersTotal.toFixed(2)}</Text>
                        </View>
                        <View style={styles.revenueDivider}/>
                        <View style={styles.revenueStat}>
                            <Text style={styles.revenueStatLabel}>{cashOrders.length}x Card Orders</Text>
                            <Text style={styles.revenueStatValue}>£{cardOrdersTotal.toFixed(2)}</Text>
                        </View>

                    </View>
                </View>

                {/* Stats Grid */}
                <View style={{ backgroundColor: colors.primary + '99' }}
                      className="mx-4 p-4 flex-row justify-between items-center rounded-3xl">
                    <StatCard icon="restaurant"
                              iconColor={colors.statusPreparing}
                              bgColor={colors.warningLight}
                              label="Preparing"
                              value={pendingCount}
                              delay={80}/>
                    <StatCard icon="moped"
                              iconColor={colors.statusDelivering}
                              bgColor={colors.infoLight}
                              label="Deliveries"
                              value={deliveryCount}
                              delay={120}/>
                    <StatCard icon="shopping-bag"
                              iconColor={colors.statusWaiting}
                              bgColor={'#EDE9FE'}
                              label="Collections"
                              value={collectionCount}
                              delay={160}/>
                    <StatCard icon="check-circle"
                              iconColor={colors.statusCompleted}
                              bgColor={colors.successLight}
                              label="Completed"
                              value={completedCount}
                              delay={200}/>
                </View>

                {/* Recent Orders */}
                <View style={styles.recentSection}>
                    <View style={styles.recentHeader}>
                        <Text style={styles.sectionTitle}>Recent Orders</Text>
                        <Text style={styles.sectionCount}>{recentOrders.length} latest</Text>
                    </View>
                    {recentOrders.length === 0? (
                        <View style={styles.emptyRecent}>
                            <Icon name="receipt-long" type="material" size={40} color={colors.textMuted}/>
                            <Text style={styles.emptyText}>No orders yet today</Text>
                        </View>
                    ) : (
                         recentOrders.map((order, idx) => (
                             <RecentOrderRow key={order.id} order={order} index={idx}/>
                         ))
                     )}
                </View>

                <View style={{ height: 40 }}/>
            </ScrollView>
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background
    },
    scrollContent: {
        paddingBottom: 20
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center'
    },

    // Header
    header: {
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 16
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '800',
        color: colors.text,
        letterSpacing: -0.5
    },
    headerSubtitle: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: 2
    },

    // Revenue
    revenueCard: {
        marginHorizontal: 16,
        borderRadius: 20,
        backgroundColor: colors.primaryDark,
        padding: 20,
        marginBottom: 16,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
        elevation: 8
    },
    revenueTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20
    },
    revenueLabel: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.7)',
        fontWeight: '500'
    },
    revenueValue: {
        fontSize: 36,
        fontWeight: '800',
        color: '#fff',
        marginTop: 4,
        letterSpacing: -1
    },
    revenueIconBg: {
        width: 52,
        height: 52,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.15)',
        alignItems: 'center',
        justifyContent: 'center'
    },
    revenueBottom: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 14,
        padding: 14
    },
    revenueStat: {
        flex: 1,
        alignItems: 'center'
    },
    revenueStatValue: {
        fontSize: 20,
        fontWeight: '800',
        color: '#fff'
    },
    revenueStatLabel: {
        fontSize: 14,
        color: 'rgb(255,255,255)',
        marginTop: 2,
        fontWeight: '500'
    },
    revenueDivider: {
        width: 1,
        backgroundColor: 'rgba(255,255,255,0.15)'
    },

    // Stats
    statCard: {
        width: '47%',
        flexGrow: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: 14,
        padding: 14,
        gap: 12,
        borderWidth: 1,
        borderColor: colors.border,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 6,
        elevation: 1
    },
    statIconBg: {
        width: 42,
        height: 42,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center'
    },
    statLabel: {
        fontSize: 12,
        color: '#fff',
        fontWeight: '500',
        textAlign: 'center',
        paddingTop: 8
    },
    statValue: {
        fontSize: 22,
        fontWeight: '800',
        color: '#fff',
        marginTop: 1,
        textAlign: 'center'
    },

    // Recent Orders
    recentSection: {
        margin: 16
    },
    recentHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text
    },
    sectionCount: {
        fontSize: 13,
        color: colors.textMuted,
        fontWeight: '500'
    },
    recentRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: 14,
        padding: 14,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: colors.border
    },
    recentLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1
    },
    recentIdBadge: {
        width: 40,
        height: 40,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center'
    },
    recentIdText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '800'
    },
    recentName: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text
    },
    recentTime: {
        fontSize: 12,
        color: colors.textMuted,
        marginTop: 2
    },
    recentPrice: {
        fontSize: 15,
        fontWeight: '700',
        color: colors.text
    },
    statusDot: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 8,
        marginTop: 4
    },
    statusDotText: {
        color: '#fff',
        fontSize: 9,
        fontWeight: '700',
        letterSpacing: 0.3
    },
    emptyRecent: {
        alignItems: 'center',
        paddingVertical: 40,
        gap: 8
    },
    emptyText: {
        fontSize: 15,
        color: colors.textMuted,
        fontWeight: '500'
    }
})