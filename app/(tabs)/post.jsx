import ApiManager from '@/apiManager/apiManager'
import React, { useCallback, useState } from 'react'
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { Icon } from '@rneui/themed'
import { useFocusEffect } from 'expo-router'
import SettingsRow from '@/components/SettingsRow'
import { colors } from '@/constants/colors'

const CATEGORIES = [
    { key: 'promo', label: 'Promotion', icon: 'local-offer', color: colors.statusPreparing },
    { key: 'announcement', label: 'Announcement', icon: 'campaign', color: colors.info },
    { key: 'update', label: 'Menu Update', icon: 'restaurant-menu', color: colors.success },
    { key: 'event', label: 'Event', icon: 'event', color: colors.statusWaiting },
]

// Texts are off for each new post, as they cost money.
const ALSO_BY = { email: true, sms: false }

// The SMS Works charges 4.4p plus VAT for up to 160 letters, or for each 153 when there are more.
const PENCE_PER_TEXT = 5
const ADDED_TO_TEXTS = 92 // the restaurant's name, and a link for not getting any more

const countCustomers = n => `${n} customer${n === 1 ? '' : 's'}`

function textsCost(customers, post) {
    const letters = post.length + ADDED_TO_TEXTS
    const pence = customers * PENCE_PER_TEXT * (letters <= 160 ? 1 : Math.ceil(letters / 153))
    return pence < 100 ? `${pence}p` : `£${(pence / 100).toFixed(2)}`
}

export default function PostScreen() {
    const [title, setTitle] = useState('')
    const [body, setBody] = useState('')
    const [selectedCategory, setSelectedCategory] = useState(null)
    const [posting, setPosting] = useState(false)
    const [alsoBy, setAlsoBy] = useState(ALSO_BY)
    const [audience, setAudience] = useState(null) // null until loaded from the server

    useFocusEffect(useCallback(() => {
        ApiManager.getAudience()
            .then(res => { if (res.success) setAudience(res.data) })
            .catch(error => console.log('Failed to load who wants offers', error))
    }, []))

    const isValid = title.trim().length > 0 && body.trim().length > 0 && selectedCategory !== null

    // Neither can be used until it's set up on the server, which gives null for one that isn't.
    const { email = null, sms = null, mostEmails } = audience ?? {}
    const byEmail = alsoBy.email && email > 0 && email <= mostEmails
    const bySms = alsoBy.sms && sms > 0
    const cost = textsCost(sms, title.trim() + body.trim())

    const send = async () => {
        setPosting(true)
        try {
            const res = await ApiManager.broadcast({ category: selectedCategory, title, message: body, email: byEmail, sms: bySms })
            if (!res.success) throw new Error(res.error)

            const { customers, pushed, emailed, texted } = res.data
            setTitle('')
            setBody('')
            setSelectedCategory(null)
            setAlsoBy(ALSO_BY)
            Alert.alert('Posted!', [
                `Sent to ${countCustomers(customers)} in the app, with a push notification to ${pushed} phone${pushed === 1? '' : 's'}.`,
                byEmail && (emailed > 0? `Emailed to ${countCustomers(emailed)}.` : 'The emails couldn\'t be sent.'),
                bySms && (texted > 0? `Texted to ${countCustomers(texted)}.` : 'The texts couldn\'t be sent.')
            ].filter(Boolean).join('\n'))
        } catch (error) {
            console.log('Failed to post', error)
            Alert.alert('Could not post', error?.message ?? String(error))
        } finally {
            setPosting(false)
        }
    }

    const handlePost = () => {
        if (!isValid || posting) return
        const extras = [
            byEmail && `emailed to ${countCustomers(email)}`,
            bySms && `texted to ${countCustomers(sms)} for about ${cost}`
        ].filter(Boolean).join(' and ')
        Alert.alert('Send to all customers?', `${extras && `It will also be ${extras}. `}This can't be undone.`, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Send', onPress: send }
        ])
    }

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar style="dark" />
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled">

                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>Post</Text>
                        <Text style={styles.headerSubtitle}>Share an update with customers</Text>
                    </View>

                    {/* Category Selection */}
                    <View>
                        <Text style={styles.sectionLabel}>Category</Text>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.categoryScroll}>
                            {CATEGORIES.map((cat) => {
                                const isActive = selectedCategory === cat.key
                                return (
                                    <TouchableOpacity
                                        key={cat.key}
                                        activeOpacity={0.7}
                                        onPress={() => setSelectedCategory(cat.key)}
                                        style={[
                                            styles.categoryChip,
                                            isActive && { backgroundColor: cat.color + '18', borderColor: cat.color }
                                        ]}>
                                        <Icon
                                            name={cat.icon}
                                            type="material"
                                            size={18}
                                            color={isActive ? cat.color : colors.textMuted}
                                        />
                                        <Text style={[
                                            styles.categoryLabel,
                                            isActive && { color: cat.color, fontWeight: '700' }
                                        ]}>
                                            {cat.label}
                                        </Text>
                                    </TouchableOpacity>
                                )
                            })}
                        </ScrollView>
                    </View>

                    {/* Title Input */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.sectionLabel}>Title</Text>
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.titleInput}
                                placeholder="What's the headline?"
                                placeholderTextColor={colors.textMuted}
                                value={title}
                                onChangeText={setTitle}
                                maxLength={80}
                            />
                            <Text style={styles.charCount}>{title.length}/80</Text>
                        </View>
                    </View>

                    {/* Body Input */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.sectionLabel}>Message</Text>
                        <View style={[styles.inputContainer, styles.bodyContainer]}>
                            <TextInput
                                style={styles.bodyInput}
                                placeholder="Write the details of your post..."
                                placeholderTextColor={colors.textMuted}
                                value={body}
                                onChangeText={setBody}
                                multiline
                                textAlignVertical="top"
                                maxLength={500}
                            />
                            <Text style={styles.charCount}>{body.length}/500</Text>
                        </View>
                    </View>

                    {/* Email and Texts */}
                    {(email !== null || sms !== null) && (
                        <View style={styles.inputGroup}>
                            <Text style={styles.sectionLabel}>Also send by</Text>
                            <View style={styles.alsoCard}>
                                {email !== null && (
                                    <SettingsRow
                                        icon="mail-outline"
                                        iconColor={colors.info}
                                        label="Email"
                                        subtitle={email === 0? 'No customers have asked for this yet'
                                            : email > mostEmails? `${countCustomers(email)} is more than the email plan allows`
                                            : `${countCustomers(email)} asked for this`}
                                        rightElement={
                                            <Switch
                                                value={byEmail}
                                                disabled={email === 0 || email > mostEmails}
                                                onValueChange={value => setAlsoBy({ ...alsoBy, email: value })}
                                                trackColor={{ false: colors.border, true: colors.info + '60' }}
                                                thumbColor={byEmail? colors.info : colors.textMuted}
                                            />
                                        }
                                        isLast={sms === null}
                                    />
                                )}
                                {sms !== null && (
                                    <SettingsRow
                                        icon="sms"
                                        iconColor={colors.success}
                                        label="Text message"
                                        subtitle={sms === 0? 'No customers have asked for this yet' : `${countCustomers(sms)} asked for this (${cost})`}
                                        rightElement={
                                            <Switch
                                                value={bySms}
                                                disabled={sms === 0}
                                                onValueChange={value => setAlsoBy({ ...alsoBy, sms: value })}
                                                trackColor={{ false: colors.border, true: colors.success + '60' }}
                                                thumbColor={bySms? colors.success : colors.textMuted}
                                            />
                                        }
                                        isLast
                                    />
                                )}
                            </View>
                        </View>
                    )}

                    {/* Preview Card */}
                    {(title.trim() || body.trim()) && (
                        <View>
                            <Text style={styles.sectionLabel}>Preview</Text>
                            <View style={styles.previewCard}>
                                {selectedCategory && (
                                    <View style={[
                                        styles.previewCategoryBadge,
                                        { backgroundColor: CATEGORIES.find(c => c.key === selectedCategory)?.color + '18' }
                                    ]}>
                                        <Text style={[
                                            styles.previewCategoryText,
                                            { color: CATEGORIES.find(c => c.key === selectedCategory)?.color }
                                        ]}>
                                            {CATEGORIES.find(c => c.key === selectedCategory)?.label}
                                        </Text>
                                    </View>
                                )}
                                {title.trim() ? (
                                    <Text style={styles.previewTitle}>{title}</Text>
                                ) : null}
                                {body.trim() ? (
                                    <Text style={styles.previewBody}>{body}</Text>
                                ) : null}
                                <Text style={styles.previewDate}>
                                    {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                                </Text>
                            </View>
                        </View>
                    )}

                    <View style={{ height: 20 }} />
                </ScrollView>

                {/* Post Button */}
                <View style={styles.bottomBar}>
                    <TouchableOpacity
                        onPress={handlePost}
                        activeOpacity={0.8}
                        disabled={!isValid || posting}
                        style={[styles.postButton, (!isValid || posting) && styles.postButtonDisabled]}>
                        {posting ? (
                            <Text style={styles.postButtonText}>Publishing...</Text>
                        ) : (
                            <>
                                <Icon name="send" type="material" size={20} color="#fff" />
                                <Text style={styles.postButtonText}>Publish Post</Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    scrollContent: {
        paddingBottom: 20,
    },

    // Header
    header: {
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 16,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '800',
        color: colors.text,
        letterSpacing: -0.5,
    },
    headerSubtitle: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: 2,
    },

    // Section Labels
    sectionLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.textMuted,
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        marginBottom: 8,
        marginLeft: 20,
    },

    // Categories
    categoryScroll: {
        paddingHorizontal: 16,
        gap: 8,
        paddingBottom: 16,
    },
    categoryChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 14,
        backgroundColor: colors.surface,
        borderWidth: 1.5,
        borderColor: colors.border,
        gap: 6,
    },
    categoryLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.textMuted,
    },

    // Inputs
    inputGroup: {
        marginBottom: 16,
    },
    inputContainer: {
        marginHorizontal: 16,
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
    },
    titleInput: {
        fontSize: 16,
        color: colors.text,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontWeight: '600',
    },
    bodyContainer: {
        minHeight: 140,
    },
    bodyInput: {
        fontSize: 15,
        color: colors.text,
        paddingHorizontal: 16,
        paddingTop: 14,
        paddingBottom: 30,
        minHeight: 120,
        lineHeight: 22,
    },
    charCount: {
        position: 'absolute',
        bottom: 8,
        right: 12,
        fontSize: 11,
        color: colors.textMuted,
        fontWeight: '500',
    },

    // Email and Texts
    alsoCard: {
        marginHorizontal: 16,
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
    },

    // Preview
    previewSection: {
        marginTop: 4,
    },
    previewCard: {
        marginHorizontal: 16,
        backgroundColor: colors.surface,
        borderRadius: 16,
        padding: 18,
        borderWidth: 1,
        borderColor: colors.border,
        borderStyle: 'dashed',
    },
    previewCategoryBadge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        marginBottom: 10,
    },
    previewCategoryText: {
        fontSize: 12,
        fontWeight: '600',
    },
    previewTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 6,
    },
    previewBody: {
        fontSize: 14,
        color: colors.textSecondary,
        lineHeight: 20,
    },
    previewDate: {
        fontSize: 12,
        color: colors.textMuted,
        marginTop: 12,
        fontWeight: '500',
    },

    // Bottom Bar
    bottomBar: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: colors.divider,
        backgroundColor: colors.background,
    },
    postButton: {
        backgroundColor: colors.primary,
        borderRadius: 14,
        paddingVertical: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    postButtonDisabled: {
        backgroundColor: colors.textMuted,
        shadowOpacity: 0,
    },
    postButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
})