import NewOrderAlert from '@/components/NewOrderAlert'
import OrderPanel from '@/components/orders/OrderPanel'
import TearOffPrompt from '@/components/TearOffPrompt'
import Dialogs from '@/components/ui/Dialog'
import Toasts from '@/components/ui/Toast'
import { restoreSession, useSignedIn } from '@/lib/auth'
import { clearOrders, loadSavedOrders } from '@/lib/orders'
import { loadSettings } from '@/lib/settings'
import { closeOrder } from '@/lib/ordersView'
import { prepareSound } from '@/services/alertSound'
import { preparePrinter } from '@/services/sunmiPrinter'
import { ThemeProvider, useTheme } from '@/theme/ThemeContext'
import { SplashScreen, Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { setBackgroundColorAsync } from 'expo-system-ui'
import { useEffect, useState } from 'react'

// The splash screen stays until everything that's saved on the device has been read, so the first
// thing to appear is the page itself, with the orders already on it.
SplashScreen.preventAutoHideAsync()
const saved = Promise.all([loadSettings(), restoreSession(), loadSavedOrders()])

export default function RootLayout() {
    const [ready, setReady] = useState(false)
    useEffect(() => { saved.then(() => setReady(true)) }, [])

    return ready && (
        <ThemeProvider>
            <App/>
        </ThemeProvider>
    )
}

function App() {

    const { colors, dark } = useTheme()
    const signedIn = useSignedIn()

    useEffect(() => {
        SplashScreen.hide()
        const soon = requestIdleCallback(() => {
            prepareSound()
            preparePrinter().catch(error => console.log('Failed to prepare the printer', error))
        })
        return () => cancelIdleCallback(soon)
    }, [])

    // Behind everything, for the moments when one page takes over from another.
    useEffect(() => { setBackgroundColorAsync(colors.background) }, [colors])

    // Whoever signs in next shouldn't find anything left open.
    useEffect(() => {
        if (signedIn) return
        clearOrders()
        closeOrder()
    }, [signedIn])

    return (<>
        <StatusBar style={dark? 'light' : 'dark'}/>
        <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.background } }}>
            <Stack.Protected guard={signedIn}>
                <Stack.Screen name="(tabs)"/>
                <Stack.Screen name="reports"/>
            </Stack.Protected>
            <Stack.Protected guard={!signedIn}>
                <Stack.Screen name="sign-in"/>
            </Stack.Protected>
        </Stack>

        {/* Each covers the ones before it. */}
        <OrderPanel/>
        <Dialogs/>
        <Toasts/>
        <NewOrderAlert/>
        <TearOffPrompt/>
    </>)
}
