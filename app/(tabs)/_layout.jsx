import ApiManager from '@/apiManager/apiManager'
import TabBar from '@/components/TabBar/TabBar'
import FontAwesome from '@expo/vector-icons/FontAwesome'
import { Icon } from '@rneui/themed'
import { Tabs, useRouter } from 'expo-router'
import { useEffect } from 'react'
import { Alert } from 'react-native'

export default function Layout() {

    const router = useRouter()
    const newOrder = 0

    useEffect(() => {
        const eventSource = ApiManager.events()

        eventSource.addEventListener('message', (event) => {
            console.log(`new message: ${JSON.stringify(event)}`)

            const { type, data, url } = JSON.parse(event.data)

            if (type === 'NEW_ORDER') {
                router.navigate('/new-order')
            }
        })
        eventSource.addEventListener('open', (event) => {
            console.log(`open SSE connection: ${event}`)
        })
        eventSource.addEventListener('error', (event) => {
            console.log('Connection error:', event)
            Alert.alert('Lost connection to server')
        })


        return () => {
            eventSource.removeAllEventListeners()
            eventSource.close()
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

