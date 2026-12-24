import TearOffPrompt from '@/components/TearOffPrompt'
import { preparePrinter } from '@/services/sunmiPrinter'
import { setAudioModeAsync } from 'expo-audio'
import { supabase } from '@/lib/supabase'
import { Stack, useRouter } from 'expo-router'
import { useCallback, useEffect } from 'react'
import { ToastProvider } from 'react-native-toast-notifications'

export default function RootLayout() {

    console.log('Root Layout')

    return (
        <ToastProvider>
            <MainLayout />
            <TearOffPrompt />
        </ToastProvider>
    )
}

function MainLayout() {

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
            // No toasts here: the toast provider isn't ready on first mount. The orders screen
            // prepares the printer again and reports any problem.
            try {
                await preparePrinter()
            } catch (error) {
                console.log('Failed to prepare printer', error)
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

            <Stack.Screen name="management" options={{ title: 'Management' }}/>

            <Stack.Screen name="(tabs)" options={{ headerShown: false }}/>
        </Stack>
    )
}

