import ChoiceTile from '@/components/ui/Choice'
import Row, { Group } from '@/components/ui/Row'
import Screen from '@/components/ui/Screen'
import Stepper from '@/components/ui/Stepper'
import Text from '@/components/ui/Text'
import Toggle from '@/components/ui/Toggle'
import { getStaffEmail, signOut } from '@/lib/auth'
import { CANCEL, showDialog } from '@/lib/dialog'
import { MAX_COPIES, MIN_COPIES, updateSettings, useSettings } from '@/lib/settings'
import { showProblem } from '@/lib/toast'
import { changeAccepting, checkAccepting, useAccepting } from '@/services/accepting'
import { askWhichCopy } from '@/services/orderActions'
import { getPrinterStatus, printTestReceipt } from '@/services/sunmiPrinter'
import Constants from 'expo-constants'
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { Linking, StyleSheet, View } from 'react-native'

const SUPPORT_EMAIL = 'support@nexacommerce.co.uk'

const THEMES = [
    { theme: 'auto', title: 'Auto', icon: 'theme-light-dark' },
    { theme: 'light', title: 'Light', icon: 'weather-sunny' },
    { theme: 'dark', title: 'Dark', icon: 'weather-night' }
]

const change = changes => updateSettings(changes).catch(() => showProblem('That setting couldn\'t be saved.'))

const askToSignOut = () => showDialog({
    icon: 'logout',
    tone: 'danger',
    title: 'Sign out?',
    text: 'This till will stop receiving orders until someone signs in again.',
    actions: [
        { title: 'Sign out', variant: 'danger', onPress: () => signOut().catch(error => showProblem(`You're still signed in. ${error.message}`)) },
        CANCEL
    ]
})

const contactSupport = () =>
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Indian Valley staff app support')}`)
        .catch(() => showDialog({ icon: 'email-outline', title: 'Contact support', text: `Email us at ${SUPPORT_EMAIL}` }))

const askToTestPrint = () => askWhichCopy('Test print', copies =>
    printTestReceipt(copies).catch(error => showProblem(`The test didn't print. ${error.message}`)))

export default function OptionsPage() {

    const router = useRouter()
    const settings = useSettings()
    const { accepting, saving } = useAccepting()
    const printer = usePrinterStatus()

    const [email, setEmail] = useState('')
    useEffect(() => { getStaffEmail().then(setEmail) }, [])

    useFocusEffect(useCallback(() => { checkAccepting() }, []))

    const { autoPrint, kitchenCopies, customerCopies, soundEnabled, theme } = settings

    return (
        <Screen title="Options">
            <Group title="Restaurant">
                <Toggle icon="storefront"
                        tone={accepting === false? 'danger' : 'accent'}
                        title="Accept orders"
                        subtitle={accepting === null? 'Not available. Check the connection.' : accepting? 'Customers can order' : 'New orders are paused'}
                        value={accepting === true}
                        disabled={accepting === null || saving}
                        onValueChange={changeAccepting}/>
                <Row icon="chart-box" title="Reports" subtitle="Past orders, and totals for days and weeks" onPress={() => router.navigate('/reports')}/>
            </Group>

            <Group title="New orders">
                <Toggle icon="bell-ring"
                        title="Sound"
                        subtitle="Rings until someone taps the screen"
                        value={soundEnabled}
                        onValueChange={soundEnabled => change({ soundEnabled })}/>
                <Toggle icon="printer"
                        title="Print automatically"
                        subtitle="As soon as they arrive"
                        value={autoPrint}
                        onValueChange={autoPrint => change({ autoPrint })}/>
                <Row icon="chef-hat"
                     tone={autoPrint? 'gold' : 'plain'}
                     title="Kitchen copies"
                     right={<Stepper name="kitchen copies" value={kitchenCopies} min={MIN_COPIES} max={MAX_COPIES} disabled={!autoPrint}
                                     onChange={kitchenCopies => change({ kitchenCopies })}/>}/>
                <Row icon="receipt-text"
                     tone={autoPrint? 'gold' : 'plain'}
                     title="Customer copies"
                     right={<Stepper name="customer copies" value={customerCopies} min={MIN_COPIES} max={MAX_COPIES} disabled={!autoPrint}
                                     onChange={customerCopies => change({ customerCopies })}/>}/>
            </Group>

            <Group title="Printer">
                <Row icon={printer.ready === false? 'printer-alert' : 'printer'}
                     tone={printer.ready === false? 'danger' : 'accent'}
                     title={printer.ready === undefined? 'Checking...' : printer.ready? 'Ready' : 'Not ready'}
                     subtitle={printer.ready === false? printer.description : 'Tap to check again'}
                     right={false}
                     onPress={printer.check}/>
                <Row icon="receipt-text-check" title="Test print" subtitle="Prints a made-up order" onPress={askToTestPrint}/>
            </Group>

            <View style={styles.theme}>
                <Text variant="eyebrow" accessibilityRole="header" style={styles.title}>Appearance</Text>
                <View style={styles.themes}>
                    {THEMES.map(({ theme: key, title, icon }) => (
                        <ChoiceTile key={key} raised title={title} icon={icon} selected={key === theme} onPress={() => change({ theme: key })}/>
                    ))}
                </View>
            </View>

            <Group title="About">
                <Row icon="help-circle-outline" title="Support" subtitle={SUPPORT_EMAIL} onPress={contactSupport}/>
                <Row icon="logout" tone="danger" title="Sign out" subtitle={email} right={false} onPress={askToSignOut}/>
            </Group>

            <Text variant="caption" center>Version {Constants.expoConfig.version}</Text>
        </Screen>
    )
}

/** Whether the printer can print, checked each time the page is opened: { ready, description, check }. */
function usePrinterStatus() {
    const [status, setStatus] = useState({})
    const check = useCallback(async () => {
        try {
            setStatus(await getPrinterStatus())
        } catch (error) {
            setStatus({ ready: false, description: error.message })
        }
    }, [])
    useFocusEffect(useCallback(() => { check() }, [check]))
    return { ...status, check }
}

const styles = StyleSheet.create({
    theme: { gap: 8 },
    title: { marginLeft: 4 },
    themes: { flexDirection: 'row', gap: 8 }
})
