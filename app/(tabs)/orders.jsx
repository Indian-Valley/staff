import apiManager from '@/apiManager/apiManager.js'
import ApiManager from '@/apiManager/apiManager.js'
import OrdersHeader from '@/components/OrdersHeader'
import OrderStatusTab from '@/components/OrderStatusTab'
import { colors } from '@/constants/colors'
import { choosePrintCopies } from '@/lib/choosePrintCopies'
import { preparePrinter, printOrderReceipt } from '@/services/sunmiPrinter'
import { Tab, TabView } from '@rneui/themed'
import { useFocusEffect, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Image, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useToast } from 'react-native-toast-notifications'

export default function OrdersScreen() {

    const prepPrinter = async () => {
        try {
            toast.show('Preparing printer')
            await preparePrinter()
            toast.show('Prepare printer is OK')
        } catch (error) {
            console.log(error)
            toast.show(`Failed to prepare printer. ${error}`)
        }
    }

    useEffect(() => {
        prepPrinter()
    }, [])

    const navigation = useRouter()
    const toast = useToast()

    const [index, setIndex] = useState(0)
    const [orders, setOrders] = useState([])
    const [pendingOrders, setPendingOrders] = useState([])
    const [deliveringOrders, setDeliveringOrders] = useState([])
    const [waitingOrders, setWaitingOrders] = useState([])
    const [completedOrders, setCompletedOrders] = useState([])
    const [loading, setLoading] = useState(false)

    // Also runs when the new order alert is dismissed, so orders that just arrived are listed.
    useFocusEffect(useCallback(() => {
        fetchOrders()
    }, []))

    const printPressed = useCallback((order, address, customer) => {
        choosePrintCopies(`Print order #${order.id}`, async (copies) => {
            try {
                await printOrderReceipt(order, address, customer, copies)
            } catch (error) {
                console.log(error)
                toast.show(`Printing failed. ${error}`)
            }
        })
    }, [toast])

    const fetchOrders = async () => {
        try {
            console.log('fetching live orders')
            setLoading(true)

            const ordersRes = await ApiManager.getTodayOrders()

            if (ordersRes.success) {
                setOrders(ordersRes.data)

                setPendingOrders(ordersRes.data.filter(order => order.status === 'PENDING'))
                setDeliveringOrders(ordersRes.data.filter(order => order.status === 'DELIVERING'))
                setWaitingOrders(ordersRes.data.filter(order => order.status === 'READY TO COLLECT'))
                setCompletedOrders(ordersRes.data.filter(order => order.status === 'COMPLETED'))

            } else {
                console.log('Error fetching orders:', ordersRes.error)
                Alert.alert('Error fetching orders:', ordersRes.error)
            }
        } catch (error) {
            console.error('Error fetching orders:', error)
            Alert.alert('Error fetching orders', error)
        } finally {
            setLoading(false)
        }
    }

    const cancelOrder = async (id) => {
        Alert.alert('ARE YOU SURE?', 'Are you sure you want to cancel this order?', [
            {
                text: 'YES',
                style: 'destructive',
                onPress: async () => {
                    console.log(`deleting order: ${id}`)
                    await ApiManager.deleteOrder(id)
                    await fetchOrders()
                }
            }, {
                text: 'NO',
                style: 'cancel'
            }
        ])
    }

    const updateOrder = async (order, status) => {
        setLoading(true)
        console.log(`updating order: ${order.id} to ${status}`)
        const updateRes = await ApiManager.updateOrderStatus(order.id, status)

        if (updateRes.success) {
            fetchOrders()
        } else {
            console.error('Error updating order status:', updateRes.error)
        }

        setLoading(false)
    }

    const tabContainerStyle = (active) => ({
        backgroundColor: active? colors.primary : colors.surfaceElevated,
        borderBottomWidth: 0
    })

    const tabTitleStyle = (active) => ({
        fontSize: 11,
        fontWeight: active? '700' : '500',
        color: '#fff',
        letterSpacing: 0.3
    })

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar style="dark"/>

            <OrdersHeader orderCount={orders.length} onRefresh={fetchOrders}/>

            {/* Tab Bar */}
            <Tab value={index}
                 onChange={(e) => setIndex(e)}
                 indicatorStyle={styles.tabIndicator}
                 variant="primary"
                 dense>
                <Tab.Item
                    title="Preparing"
                    containerStyle={tabContainerStyle}
                    titleStyle={tabTitleStyle}
                    icon={{ name: 'restaurant', type: 'material', color: 'white', size: 18 }}
                />
                <Tab.Item
                    title="Delivering"
                    containerStyle={tabContainerStyle}
                    titleStyle={tabTitleStyle}
                    icon={{ name: 'moped', type: 'material', color: 'white', size: 18 }}
                />
                <Tab.Item
                    title="Pickup"
                    containerStyle={tabContainerStyle}
                    titleStyle={tabTitleStyle}
                    icon={{ name: 'shopping-bag', type: 'material', color: 'white', size: 18 }}
                />
                <Tab.Item
                    title="Done"
                    containerStyle={tabContainerStyle}
                    titleStyle={tabTitleStyle}
                    icon={{ name: 'check-circle', type: 'material', color: 'white', size: 18 }}
                />
            </Tab>

            {/* Content */}
            {loading? (
                <View style={styles.loadingContainer}>
                    <Image source={require('../../assets/images/cook.gif')}
                           style={styles.loadingImage}/>
                    <Text style={styles.loadingText}>Loading orders...</Text>
                </View>
            ) : (
                 <TabView value={index}
                          onChange={setIndex}
                          animationType="spring"
                          containerStyle={styles.tabViewContainer}>

                     <TabView.Item style={styles.tabViewItem}>
                         <OrderStatusTab title="PREPARING"
                                         orders={pendingOrders}
                                         updateStatusPressed={updateOrder}
                                         nextOrderStatus={({ is_delivery }) => is_delivery?
                                                                               'DELIVERING' :
                                                                               'READY TO COLLECT'}
                                         nextStatusMessage={({ is_delivery }) => is_delivery?
                                                                                 'Mark as Delivering' :
                                                                                 'Mark as Ready to Collect'}
                                         printPressed={printPressed}
                                         cancelOrderPressed={cancelOrder}/>
                     </TabView.Item>

                     <TabView.Item style={styles.tabViewItem}>
                         <OrderStatusTab title="DELIVERING"
                                         orders={deliveringOrders}
                                         updateStatusPressed={updateOrder}
                                         nextOrderStatus={() => 'COMPLETED'}
                                         nextStatusMessage={() => 'Mark as Completed'}
                                         printPressed={printPressed}
                                         cancelOrderPressed={cancelOrder}/>
                     </TabView.Item>

                     <TabView.Item style={styles.tabViewItem}>
                         <OrderStatusTab title="WAITING FOR PICKUP"
                                         orders={waitingOrders}
                                         updateStatusPressed={updateOrder}
                                         nextOrderStatus={() => 'COMPLETED'}
                                         nextStatusMessage={() => 'Mark as Completed'}
                                         printPressed={printPressed}
                                         cancelOrderPressed={cancelOrder}/>
                     </TabView.Item>

                     <TabView.Item style={styles.tabViewItem}>
                         <OrderStatusTab title="COMPLETED"
                                         orders={completedOrders}
                                         printPressed={printPressed}
                                         cancelOrderPressed={cancelOrder}/>
                     </TabView.Item>
                 </TabView>
             )}
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background
    },
    tabIndicator: {
        backgroundColor: '#fff',
        height: 3,
        borderRadius: 2
    },
    tabViewContainer: {
        flex: 1
    },
    tabViewItem: {
        width: '100%'
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center'
    },
    loadingImage: {
        width: 64,
        height: 64,
        marginBottom: 12
    },
    loadingText: {
        fontSize: 16,
        color: colors.textMuted,
        fontWeight: '500'
    }
})