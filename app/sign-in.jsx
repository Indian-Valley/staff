import AboveKeyboard from '@/components/ui/AboveKeyboard'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Text from '@/components/ui/Text'
import { signIn } from '@/lib/auth'
import { BRAND_GRADIENT } from '@/theme'
import { useTheme } from '@/theme/ThemeContext'
import { StatusBar } from 'expo-status-bar'
import { useRef, useState } from 'react'
import { Image, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

/** Staff sign in once on each till, and stay signed in. */
export default function SignInPage() {

    const { cardStyle } = useTheme()
    const insets = useSafeAreaInsets()

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [busy, setBusy] = useState(false)
    const [problem, setProblem] = useState(null)
    const passwordBox = useRef(null)

    const submit = async () => {
        if (!email.trim() || !password) return setProblem('Enter your email and password.')
        setBusy(true)
        setProblem(null)
        try {
            await signIn(email, password) // the root layout then shows the orders
        } catch (error) {
            setProblem(error.message)
            setBusy(false)
        }
    }

    return (
        <View style={[styles.fill, { backgroundImage: BRAND_GRADIENT }]}>
            <StatusBar style="light"/>
            <AboveKeyboard gap={8} style={styles.fill}>
                <ScrollView keyboardShouldPersistTaps="handled"
                            contentContainerStyle={[styles.page, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
                    <Image source={require('@/assets/images/logos/logo-green512.png')} fadeDuration={0} accessibilityLabel="Indian Valley" style={styles.logo}/>
                    <View>
                        <Text variant="display" tone="onFill" center>Ready to serve?</Text>
                        <Text tone="onFill" center>Sign in to start taking orders</Text>
                    </View>

                    <View style={[cardStyle, styles.card]}>
                        <Field label="Email"
                               icon="email-outline"
                               value={email}
                               onChangeText={setEmail}
                               keyboardType="email-address"
                               autoComplete="email"
                               autoCapitalize="none"
                               autoCorrect={false}
                               returnKeyType="next"
                               submitBehavior="submit"
                               onSubmitEditing={() => passwordBox.current?.focus()}/>
                        <Field ref={passwordBox}
                               label="Password"
                               icon="lock-outline"
                               value={password}
                               onChangeText={setPassword}
                               secureTextEntry
                               autoComplete="password"
                               autoCapitalize="none"
                               returnKeyType="go"
                               error={problem}
                               onSubmitEditing={submit}/>
                        <Button title="Sign in" loading={busy} onPress={submit}/>
                    </View>
                </ScrollView>
            </AboveKeyboard>
        </View>
    )
}

const styles = StyleSheet.create({
    fill: { flex: 1 },
    page: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 24, paddingHorizontal: 20 },
    logo: { width: 112, height: 112 },
    card: { alignSelf: 'center', width: '100%', maxWidth: 440, gap: 16, padding: 20, borderRadius: 24 }
})
