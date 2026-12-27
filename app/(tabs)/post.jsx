import ApiManager from '@/apiManager/apiManager'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ChoiceTile from '@/components/ui/Choice'
import Field from '@/components/ui/Field'
import { IconTile } from '@/components/ui/Icon'
import { Group } from '@/components/ui/Row'
import Screen from '@/components/ui/Screen'
import Text from '@/components/ui/Text'
import Toggle from '@/components/ui/Toggle'
import { CANCEL, showDialog } from '@/lib/dialog'
import { count } from '@/lib/format'
import { showProblem } from '@/lib/toast'
import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { StyleSheet, View } from 'react-native'

const CATEGORIES = [
    { key: 'promo', title: 'Promotion', icon: 'ticket-percent' },
    { key: 'announcement', title: 'News', icon: 'bullhorn' },
    { key: 'update', title: 'Menu update', icon: 'silverware-fork-knife' },
    { key: 'event', title: 'Event', icon: 'calendar-star' }
]

// Texts are off for each new post, as they cost money.
const NEW_POST = { category: null, title: '', message: '', email: true, sms: false }

// The SMS Works charges 4.4p plus VAT for up to 160 letters, or for each 153 when there are more.
const PENCE_PER_TEXT = 5
const ADDED_TO_TEXTS = 92 // the restaurant's name, and a link for not getting any more

function textsCost(customers, post) {
    const letters = post.length + ADDED_TO_TEXTS
    const pence = customers * PENCE_PER_TEXT * (letters <= 160? 1 : Math.ceil(letters / 153))
    return pence < 100? `${pence}p` : `£${(pence / 100).toFixed(2)}`
}

const customersAsked = number => number === 0? 'No customers have asked for this yet' : `${count(number, 'customer')} asked for this`

/** Sends a message to every customer. */
export default function PostPage() {

    const [post, setPost] = useState(NEW_POST)
    const [sending, setSending] = useState(false)
    const [audience, setAudience] = useState(null) // null until the server has said

    useFocusEffect(useCallback(() => {
        ApiManager.getAudience().then(setAudience).catch(error => console.log('Failed to load who wants offers', error))
    }, []))

    const change = changes => setPost(before => ({ ...before, ...changes }))

    const { category, title, message } = post
    const chosen = CATEGORIES.find(({ key }) => key === category)
    const complete = chosen && title.trim() !== '' && message.trim() !== ''

    // The server gives null for one that hasn't been set up.
    const { email = null, sms = null, mostEmails } = audience ?? {}
    const byEmail = post.email && email > 0 && email <= mostEmails
    const bySms = post.sms && sms > 0
    const cost = textsCost(sms, title.trim() + message.trim())

    const send = async () => {
        setSending(true)
        try {
            const { customers, pushed, emailed, texted } = await ApiManager.broadcast({ category, title, message, email: byEmail, sms: bySms })
            setPost(NEW_POST)
            showDialog({
                icon: 'check',
                title: 'Posted!',
                text: [
                    `Sent to ${count(customers, 'customer')} in the app, with a push notification to ${count(pushed, 'phone')}.`,
                    byEmail && (emailed > 0? `Emailed to ${count(emailed, 'customer')}.` : 'The emails couldn\'t be sent.'),
                    bySms && (texted > 0? `Texted to ${count(texted, 'customer')}.` : 'The texts couldn\'t be sent.')
                ].filter(Boolean).join('\n')
            })
        } catch (error) {
            showProblem(`It wasn't posted. ${error.message}`)
        } finally {
            setSending(false)
        }
    }

    const askToSend = () => {
        const extras = [
            byEmail && `emailed to ${count(email, 'customer')}`,
            bySms && `texted to ${count(sms, 'customer')} for about ${cost}`
        ].filter(Boolean).join(' and ')
        showDialog({
            icon: 'bullhorn',
            title: 'Send to all customers?',
            text: `${extras && `It will also be ${extras}. `}This can't be undone.`,
            actions: [{ title: 'Send', icon: 'send', onPress: send }, CANCEL]
        })
    }

    return (
        <Screen title="New post">
            <View style={styles.categories}>
                <Text variant="label" style={styles.label}>What is it?</Text>
                {[CATEGORIES.slice(0, 2), CATEGORIES.slice(2)].map((pair, i) => (
                    <View key={i} style={styles.pair}>
                        {pair.map(({ key, title, icon }) => (
                            <ChoiceTile key={key} raised title={title} icon={icon} selected={key === category} onPress={() => change({ category: key })}/>
                        ))}
                    </View>
                ))}
            </View>

            <Card>
                <Field label="Title"
                       placeholder="What's the headline?"
                       value={title}
                       onChangeText={title => change({ title })}
                       maxLength={80}/>
                <Field label="Message"
                       placeholder="Write the details here"
                       value={message}
                       onChangeText={message => change({ message })}
                       maxLength={500}
                       multiline/>
            </Card>

            {(email !== null || sms !== null) && (
                <Group title="Also send by">
                    {email !== null && (
                        <Toggle icon="email-outline"
                                title="Email"
                                subtitle={email > mostEmails? `${count(email, 'customer')} is more than the email plan allows` : customersAsked(email)}
                                value={byEmail}
                                disabled={email === 0 || email > mostEmails}
                                onValueChange={email => change({ email })}/>
                    )}
                    {sms !== null && (
                        <Toggle icon="message-text-outline"
                                title="Text message"
                                subtitle={sms === 0? customersAsked(sms) : `${customersAsked(sms)} (${cost})`}
                                value={bySms}
                                disabled={sms === 0}
                                onValueChange={sms => change({ sms })}/>
                    )}
                </Group>
            )}

            {(title.trim() !== '' || message.trim() !== '') && (
                <View style={styles.categories}>
                    <Text variant="label" style={styles.label}>How it will look</Text>
                    <Card style={styles.preview}>
                        <IconTile name={chosen?.icon ?? 'bell'}/>
                        <View style={styles.fill}>
                            <Text variant="heading">{title.trim() || 'Title'}</Text>
                            <Text tone="muted">{message.trim() || 'Message'}</Text>
                        </View>
                    </Card>
                </View>
            )}

            <Button title="Send to all customers" icon="send" loading={sending} disabled={!complete} onPress={askToSend}/>
        </Screen>
    )
}

const styles = StyleSheet.create({
    fill: { flex: 1, gap: 2 },
    categories: { gap: 8 },
    label: { marginLeft: 4 },
    pair: { flexDirection: 'row', gap: 8 },
    preview: { flexDirection: 'row' }
})
