import OrderCard from '@/components/OrderCard'
import { colors } from '@/constants/colors'
import { Icon } from '@rneui/themed'
import { useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'

function EmptyState({ title }) {
    return (
        <View style={styles.emptyContainer}>
            <View style={styles.emptyIconContainer}>
                <Icon name="inbox" type="material" size={48} color={colors.textMuted}/>
            </View>
            <Text style={styles.emptyTitle}>No {title.toLowerCase()} orders</Text>
            <Text style={styles.emptySubtitle}>Orders will appear here when they are {title.toLowerCase()}</Text>
        </View>
    )
}

export default function OrderStatusTab({
                                           title,
                                           orders,
                                           updateStatusPressed = null,
                                           nextOrderStatus,
                                           nextStatusMessage,
                                           printPressed,
                                           cancelOrderPressed
                                       }) {

    const [pressedOrderId, setPressedOrderId] = useState(null)

    const orderPressed = (id) => {
        setPressedOrderId(pressedOrderId === id? null : id)
    }

    return (
        <View style={styles.container}>
            <View style={styles.headerRow}>
                <Text style={styles.sectionTitle}>{title}</Text>
                <View style={styles.countBadge}>
                    <Text style={styles.countText}>{orders.length}</Text>
                </View>
            </View>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}>
                {orders.length === 0? (
                    <EmptyState title={title}/>
                ) : (
                     orders.map((order, index) => (
                         <OrderCard
                             key={order.id}
                             order={order}
                             index={index}
                             isActive={order.id === pressedOrderId}
                             onPress={() => orderPressed(order.id)}
                             updateStatusPressed={updateStatusPressed}
                             nextOrderStatus={nextOrderStatus}
                             nextStatusMessage={nextStatusMessage}
                             printPressed={printPressed}
                             cancelOrderPressed={cancelOrderPressed}
                         />
                     ))
                 )}
                <View style={{ height: 120 }}/>
            </ScrollView>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: 8
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
        paddingBottom: 8,
        gap: 8
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: colors.textSecondary,
        letterSpacing: 1.2,
        textTransform: 'uppercase'
    },
    countBadge: {
        backgroundColor: colors.primary,
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 2,
        minWidth: 28,
        alignItems: 'center'
    },
    countText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '700'
    },
    scrollView: {
        flex: 1
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 4
    },

    // Empty State
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 80
    },
    emptyIconContainer: {
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: colors.borderLight,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.textSecondary,
        marginBottom: 4
    },
    emptySubtitle: {
        fontSize: 14,
        color: colors.textMuted,
        textAlign: 'center',
        maxWidth: 260
    },

    // Card
    card: {
        backgroundColor: colors.surface,
        borderRadius: 16,
        padding: 16,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: colors.border,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2
    },
    cardActive: {
        borderColor: colors.primary,
        borderWidth: 1.5,
        shadowOpacity: 0.08,
        shadowRadius: 12
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start'
    },
    cardHeaderLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1
    },
    orderIdBadge: {
        backgroundColor: colors.primaryDark,
        borderRadius: 10,
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center'
    },
    orderIdText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '800'
    },
    customerName: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.text
    },
    orderTime: {
        fontSize: 13,
        color: colors.textMuted,
        marginTop: 2
    },
    typeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
        gap: 4
    },
    typeText: {
        fontSize: 12,
        fontWeight: '600'
    },
    orderTotal: {
        fontSize: 16,
        fontWeight: '800',
        color: colors.text,
        marginTop: 4
    },
    chipRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 10
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.borderLight,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 20,
        gap: 5
    },
    chipText: {
        fontSize: 12,
        color: colors.textSecondary,
        fontWeight: '500'
    },

    // Expanded
    expandedContent: {
        marginTop: 14,
        borderTopWidth: 1,
        borderTopColor: colors.divider,
        paddingTop: 14
    },
    itemsContainer: {
        backgroundColor: colors.card,
        borderRadius: 12,
        padding: 14,
        borderWidth: 1,
        borderColor: colors.borderLight
    },
    itemsHeader: {
        fontSize: 13,
        fontWeight: '700',
        color: colors.textSecondary,
        letterSpacing: 0.5,
        textTransform: 'uppercase',
        marginBottom: 10
    },
    itemRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 6
    },
    itemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1
    },
    qtyBadge: {
        backgroundColor: colors.primary + '15',
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 2,
        marginRight: 10
    },
    qtyText: {
        fontSize: 13,
        fontWeight: '700',
        color: colors.primary
    },
    itemName: {
        fontSize: 15,
        color: colors.text,
        flex: 1
    },
    itemPrice: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textSecondary
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 10,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: colors.border
    },
    totalLabel: {
        fontSize: 15,
        fontWeight: '700',
        color: colors.text
    },
    totalValue: {
        fontSize: 17,
        fontWeight: '800',
        color: colors.primary
    },

    // Actions
    actionButtons: {
        marginTop: 14,
        gap: 10
    },
    primaryAction: {
        backgroundColor: colors.primary,
        borderRadius: 12,
        paddingVertical: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8
    },
    primaryActionText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '700',
        letterSpacing: 0.3
    },
    secondaryActions: {
        flexDirection: 'row',
        gap: 10
    },
    secondaryAction: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: colors.primary + '0D',
        borderWidth: 1,
        borderColor: colors.primary + '20'
    },
    secondaryActionText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.primary
    },
    dangerAction: {
        backgroundColor: colors.dangerLight,
        borderColor: colors.danger + '30'
    },
    dangerText: {
        color: colors.danger
    }
})