import { preparePrinter, printOrderReceipt } from '@/services/sunmiPrinter'
import { setAudioModeAsync } from 'expo-audio'
import { supabase } from '@/lib/supabase'
import { Stack, useRouter } from 'expo-router'
import { useCallback, useEffect } from 'react'
import { ToastProvider, useToast } from 'react-native-toast-notifications'

export default function RootLayout() {

    console.log('Root Layout')

    return (
        <ToastProvider>
            <MainLayout />
        </ToastProvider>
    )
}

function MainLayout() {

    const toast = useToast()
    const router = useRouter()

    // Back to the sign-in screen when the session ends (signed out in settings, or the
    // refresh token was revoked).
    useEffect(() => {
        const { data } = supabase.auth.onAuthStateChange((event) => {
            if (event === 'SIGNED_OUT') router.replace('/')
        })
        return () => data.subscription.unsubscribe()
    }, [])

    // Initialise printer on mount
    useEffect(() => {
        (async () => {
            try {
                toast.show('Preparing printer')
                await preparePrinter()
                toast.show('Prepare printer is OK')
            } catch (error) {
                console.log(error)
                toast.show(`Failed to prepare printer. ${error}`)
            }
        })()
    }, [])

    // Configure Audio on mount
    useEffect(() => {
        const configureAudio = async () => {
            try {
                await setAudioModeAsync({
                    interruptionMode: 'mixWithOthers',
                    playsInSilentMode: true,
                });
            } catch (error) {
                console.error('Failed to configure audio:', error);
            }
        };

        configureAudio();
    }, []);

    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" options={{ title: 'index' }}/>
            <Stack.Screen name="new-order" options={{ title: 'new-order', presentation: 'fullScreenModal' }}/>

            <Stack.Screen name="(tabs)" options={{ headerShown: false }}/>
        </Stack>
    )
}

