import ApiManager from '@/apiManager/apiManager'
import TabBar from '@/components/TabBar/TabBar'
import FontAwesome from '@expo/vector-icons/FontAwesome'
import { Icon } from '@rneui/themed'
import { Tabs, useRouter } from 'expo-router'
import { useEffect } from 'react'
import { getAccessToken } from '@/lib/supabase'
import { checkForNewOrders } from '@/services/autoPrint'
import { useToast } from 'react-native-toast-notifications'

// The server sends nothing on the event stream until the first order, so a connection that has
// silently died looks the same as a quiet one. Checking regularly means no order is missed.
const AUTO_PRINT_CHECK_INTERVAL = 60_000

export default function Layout() {

    const router = useRouter()
    const toast = useToast()
    const newOrder = 0

    useEffect(() => {
        let cancelled = false
        let eventSource = null
        let retryTimer = null
        let retryDelay = 2_000
        let warned = false

        const autoPrint = async () => {
            try {
                await checkForNewOrders()
            } catch (error) {
                console.log('Auto print failed', error)
                toast.show(`Auto print failed. ${error?.message ?? error}`, { type: 'danger', duration: 10_000 })
            }
        }

        // The stream authenticates when it connects and SSE cannot change headers afterwards, so on
        // any error (dropped connection, or a 401 once the token expires) we reconnect with a fresh
        // token, backing off up to 30s. Staff are warned once per outage rather than on every retry.
        const connect = async () => {
            const token = await getAccessToken()
            if (cancelled) return
            if (!token) return // signed out; the root layout returns to the sign-in screen

            eventSource = ApiManager.events(token)

            eventSource.addEventListener('open', () => {
                console.log('SSE connected')
                retryDelay = 2_000
                if (warned) toast.show('Reconnected to server', { type: 'success' })
                warned = false
            })

            eventSource.addEventListener('message', (event) => {
                console.log(`new message: ${JSON.stringify(event)}`)

                const { type } = JSON.parse(event.data)

                if (type === 'NEW_ORDER') {
                    router.navigate('/new-order')
                    autoPrint()
                }
            })

            eventSource.addEventListener('error', (event) => {
                console.log('SSE error, reconnecting', event?.xhrStatus ?? event?.message ?? event)
                if (!warned) {
                    toast.show('Lost connection to server. Reconnecting...', { type: 'danger' })
                    warned = true
                }
                eventSource.removeAllEventListeners()
                eventSource.close()
                scheduleReconnect()
            })
        }

        const scheduleReconnect = () => {
            if (cancelled) return
            clearTimeout(retryTimer)
            retryTimer = setTimeout(connect, retryDelay)
            retryDelay = Math.min(retryDelay * 2, 30_000)
        }

        connect()
        autoPrint()
        const autoPrintTimer = setInterval(autoPrint, AUTO_PRINT_CHECK_INTERVAL)

        return () => {
            cancelled = true
            clearInterval(autoPrintTimer)
            clearTimeout(retryTimer)
            eventSource?.removeAllEventListeners()
            eventSource?.close()
        }
    }, [])

    return (
        <Tabs screenOptions={{ headerShown: false }} tabBar={props => <TabBar {...props} />}>

            <Tabs.Screen name="summary"
                         options={{
                             title: 'Summary',
                             tabBarIcon: ({ color }) => <FontAwesome size={24} name="money" color={color}/>
                         }}
            />
            <Tabs.Screen name="orders"
                         options={{
                             title: 'Orders',
                             tabBarIcon: ({ color }) => <FontAwesome size={22} name="shopping-bag" color={color}/>,
                             tabBarBadge: newOrder > 0? newOrder : undefined,
                             tabBarBadgeStyle: {
                                 backgroundColor: 'green'
                             }
                         }}
            />
            <Tabs.Screen name="post"
                         options={{
                             title: 'Post',
                             tabBarIcon: ({ color }) => <Icon name="upload" size={24} color={color}/>
                         }}
            />
            <Tabs.Screen name="settings"
                         options={{
                             title: 'Options',
                             tabBarIcon: ({ color }) => <Icon name="more-horiz" size={24} color={color}/>
                         }}
            />
        </Tabs>
    )
}

