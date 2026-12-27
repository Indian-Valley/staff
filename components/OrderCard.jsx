import ApiManager from '@/apiManager/apiManager'
import { colors } from '@/constants/colors'
import { Icon } from '@rneui/themed'
import { useEffect, useState } from 'react'
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native'

export default function OrderCard({
                                      order,
                                      isActive,
                                      onPress,
                                      updateStatusPressed,
                                      nextOrderStatus,
                                      nextStatusMessage,
                                      printPressed,
                                      cancelOrderPressed
                                  }) {

    const date = new Date(order.created_at)
    const timeString = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
    const dateString = `${date.getDate()}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`

    const statusColor = order.is_delivery? colors.info : colors.statusPreparing

    const [address, setAddress] = useState(null)
    const [customer, setCustomer] = useState() // undefined until it loads, null if the order has none

    useEffect(() => {
        const fetchAddress = async () => {
            const res = await ApiManager.getAddress(order.delivery_address)

            if (!res.success) {
                console.log(res.error)
                Alert.alert('Error fetching address', res.error)
            } else {

                setAddress(res.data)
            }
        }

        if (order.is_delivery) {
            fetchAddress()
        }
    }, [])

    useEffect(() => {
        const fetchCustomer = async () => {
            const res = await ApiManager.getOrderCustomerDetails(order.id)

            if (!res.success) {
                console.log(res.error)
                Alert.alert('Error fetching customer details', res.error)
            } else {
                setCustomer(res.data)
            }
        }
        fetchCustomer()
    }, [])

    return (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.7}
            style={[styles.card, isActive && styles.cardActive]}>

            {/* Card Header */}
            <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                    <View style={styles.orderIdBadge}>
                        <Text style={styles.orderIdText}>#{order.id}</Text>
                    </View>
                    <View style={{ marginLeft: 12 }}>
                        <Text style={styles.customerName}>{order.customer_name}</Text>
                        <Text style={styles.orderTime}>{timeString} · {dateString}</Text>
                    </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                    <View style={[styles.typeBadge, { backgroundColor: statusColor + '18' }]}>
                        <Icon
                            name={order.is_delivery? 'moped' : 'shopping-bag'}
                            type="material"
                            size={14}
                            color={statusColor}/>
                        <Text style={[styles.typeText, { color: statusColor }]}>
                            {order.is_delivery? 'Delivery' : 'Collection'}
                        </Text>
                    </View>
                    <Text style={styles.orderTotal}>£{order.total_price.toFixed(2)}</Text>
                </View>
            </View>

            {/* Payment method chip */}
            <View style={styles.chipRow}>
                <View style={styles.chip}>
                    <Icon name="payment" type="material" size={13} color={colors.textSecondary}/>
                    <Text style={styles.chipText}>{order.payment_method}</Text>
                </View>
                <Icon name={isActive? 'keyboard-arrow-up' : 'keyboard-arrow-down'} type="material" size={22}
                      color={colors.textMuted}/>
            </View>

            {/* Expanded Content */}
            {isActive && (
                <View style={styles.expandedContent}>


                    {/* Order Info */}
                    <View style={styles.itemsContainer} className="mt-2">
                        <Text style={styles.itemsHeader}>Order Info</Text>
                        {order.is_delivery? (
                            <View className="">
                                <Text className="text-sm">Delivery to:</Text>
                                <Text style={styles.totalValue}>{address?.line1}</Text>
                                {address?.line2? <Text style={styles.totalValue}>{address.line2}</Text> : null}
                                <Text style={styles.totalValue}>{address?.town}</Text>
                                <Text style={styles.totalValue}>{address?.postcode}</Text>
                            </View>
                        ) : (
                             <View className="flex-row">
                                 <Text className="text-sm">Collection</Text>
                             </View>
                         )}
                        <View className="flex-row mb-4">
                            <Text>
                                {order.is_asap?
                                 `ASAP (${order.target_time})` :
                                 `Target Time: ${order.target_time}`}
                            </Text>
                        </View>

                        {order.notes? (
                            <View>
                                <Text style={styles.itemsHeader}>Notes:</Text>
                                <Text>{order.notes}</Text>
                            </View>
                        ) : null}
                    </View>

                    {/* Items List */}
                    <View style={styles.itemsContainer}>
                        <Text style={styles.itemsHeader}>Order Items</Text>
                        {order.items.map((item, idx) => (
                            <View key={idx}>
                                {item.section && item.section !== order.items[idx - 1]?.section && (
                                    <Text style={styles.sectionName}>{item.section}</Text>
                                )}
                                <View style={styles.itemRow}>
                                    <View style={styles.itemLeft}>
                                        <View style={styles.qtyBadge}>
                                            <Text style={styles.qtyText}>{item.quantity}x</Text>
                                        </View>
                                        <Text style={styles.itemName}>{item.short_name ?? item.name}</Text>
                                    </View>
                                    <Text style={styles.itemPrice}>£{item.price.toFixed(2)}</Text>
                                </View>
                            </View>
                        ))}
                        <View style={styles.totalRow}>
                            <Text style={styles.totalLabel}>Total</Text>
                            <Text style={styles.totalValue}>£{order.total_price.toFixed(2)}</Text>
                        </View>
                    </View>


                    {/* Action Buttons */}
                    <View style={styles.actionButtons}>
                        {updateStatusPressed !== null && (
                            <TouchableOpacity
                                style={styles.primaryAction}
                                onPress={() => updateStatusPressed(order, nextOrderStatus(order))}
                                activeOpacity={0.8}>
                                <Icon name="check-circle" type="material" size={18} color="#fff"/>
                                <Text style={styles.primaryActionText}>{nextStatusMessage(order)}</Text>
                            </TouchableOpacity>
                        )}
                        <View style={styles.secondaryActions}>
                            <TouchableOpacity
                                style={styles.secondaryAction}
                                onPress={() => printPressed(order, address, customer)}
                                activeOpacity={0.7}>
                                <Icon name="print" type="material" size={18} color={colors.primary}/>
                                <Text style={styles.secondaryActionText}>Print</Text>
                            </TouchableOpacity>
                            {cancelOrderPressed && (
                                <TouchableOpacity
                                    style={[styles.secondaryAction, styles.dangerAction]}
                                    onPress={() => cancelOrderPressed(order.id)}
                                    activeOpacity={0.7}>
                                    <Icon name="close" type="material" size={18} color={colors.danger}/>
                                    <Text style={[styles.secondaryActionText, styles.dangerText]}>Cancel</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>
                </View>
            )}
        </TouchableOpacity>
    )
}

const styles = StyleSheet.create({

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
    sectionName: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.primary,
        marginTop: 6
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