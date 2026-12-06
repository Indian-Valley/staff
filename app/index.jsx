import LoadingButton from '@/components/LoadingButton'
import { colors } from '@/constants/colors'
import { isStaff, supabase } from '@/lib/supabase'
import { Icon } from '@rneui/themed'
import { useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    View
} from 'react-native'

const NOT_STAFF_MESSAGE = 'This account does not have staff access. Ask the manager to enable it.'

// Start screen: skips straight to the orders when a staff session is already saved on the
// device, otherwise asks the staff member to sign in once.
export default function StartScreen() {
    const router = useRouter()

    const [checkingSession, setCheckingSession] = useState(true)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        let cancelled = false
        ;(async () => {
            const { data } = await supabase.auth.getSession()
            if (cancelled) return
            const user = data?.session?.user
            if (user && isStaff(user)) {
                router.replace('/orders')
                return
            }
            if (user) {
                // A non-staff session would only get 403s from the server.
                await supabase.auth.signOut()
                setError(NOT_STAFF_MESSAGE)
            }
            setCheckingSession(false)
        })()
        return () => { cancelled = true }
    }, [])

    const signIn = async () => {
        setError('')
        if (!email.trim() || !password) {
            setError('Enter your email and password.')
            return
        }

        setLoading(true)
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password
        })
        setLoading(false)

        if (signInError) {
            setError(signInError.message)
            return
        }
        if (!isStaff(data?.user)) {
            await supabase.auth.signOut()
            setError(NOT_STAFF_MESSAGE)
            return
        }

        setPassword('')
        router.replace('/orders')
    }

    if (checkingSession) {
        return (
            <View style={styles.centered}>
                <StatusBar style="dark"/>
                <Image source={require('@/assets/images/logos/logo-wide.png')} resizeMode="contain"
                       style={styles.logo}/>
                <ActivityIndicator size="large" color="rgba(50, 50, 50, 0.5)"/>
            </View>
        )
    }

    return (
        <KeyboardAvoidingView style={styles.centered} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <StatusBar style="dark"/>
            <Image source={require('@/assets/images/logos/logo-wide.png')} resizeMode="contain" style={styles.logo}/>

            <View style={styles.form}>
                <Text style={styles.title}>Staff sign in</Text>

                <View style={styles.inputRow}>
                    <Icon name="mail" size={22} color={colors.textSecondary}/>
                    <TextInput
                        style={styles.input}
                        placeholder="Email"
                        placeholderTextColor={colors.textMuted}
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoComplete="email"
                        autoCapitalize="none"
                        autoCorrect={false}
                        returnKeyType="next"
                    />
                </View>

                <View style={styles.inputRow}>
                    <Icon name="lock" size={22} color={colors.textSecondary}/>
                    <TextInput
                        style={styles.input}
                        placeholder="Password"
                        placeholderTextColor={colors.textMuted}
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                        autoComplete="password"
                        autoCapitalize="none"
                        returnKeyType="go"
                        onSubmitEditing={signIn}
                    />
                </View>

                {!!error && <Text style={styles.error}>{error}</Text>}

                <LoadingButton text="Sign in" loading={loading} onPress={signIn}/>
            </View>
        </KeyboardAvoidingView>
    )
}

const styles = StyleSheet.create({
    centered: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface,
        padding: 24
    },
    logo: {
        width: '80%',
        height: 120,
        marginBottom: 16
    },
    form: {
        width: '100%',
        maxWidth: 420
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: colors.text,
        textAlign: 'center',
        marginBottom: 16
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.primaryLight,
        borderRadius: 14,
        paddingHorizontal: 14,
        marginBottom: 12
    },
    input: {
        flex: 1,
        paddingVertical: 14,
        marginLeft: 10,
        fontSize: 16,
        color: colors.text
    },
    error: {
        color: colors.danger,
        textAlign: 'center',
        marginBottom: 4
    }
})
