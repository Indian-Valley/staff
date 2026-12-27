import TabBar from '@/components/TabBar'
import { goLive } from '@/services/live'
import { useTheme } from '@/theme/ThemeContext'
import { router, Tabs } from 'expo-router'
import { useEffect } from 'react'

export default function TabsLayout() {

    const { colors } = useTheme()

    useEffect(goLive, [])

    // The other pages are made while nobody is waiting, so that they're there as soon as they're
    // opened. One by one, so that a tap in the meantime isn't kept waiting for all of them.
    useEffect(() => {
        const pages = ['/summary', '/post', '/settings']
        let soon
        const makeNext = () => {
            router.prefetch(pages.shift())
            if (pages.length > 0) soon = requestIdleCallback(makeNext)
        }
        soon = requestIdleCallback(makeNext)
        return () => cancelIdleCallback(soon)
    }, [])

    // TabBar draws the icons itself, so `tabBarIcon` holds an icon's name rather than a component.
    return (
        <Tabs initialRouteName="index"
              backBehavior="initialRoute"
              tabBar={props => <TabBar {...props}/>}
              screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}>
            <Tabs.Screen name="summary" options={{ title: 'Summary', tabBarIcon: 'chart-box' }}/>
            <Tabs.Screen name="index" options={{ title: 'Orders', tabBarIcon: 'shopping', tabBarBadge: true }}/>
            <Tabs.Screen name="post" options={{ title: 'Post', tabBarIcon: 'bullhorn' }}/>
            <Tabs.Screen name="settings" options={{ title: 'Options', tabBarIcon: 'dots-horizontal' }}/>
        </Tabs>
    )
}
