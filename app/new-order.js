import { useSettings } from '@/lib/settings'
import { useAudioPlayer } from 'expo-audio'
import { useRouter } from 'expo-router'
import React, { useEffect } from 'react'

import { Text, TouchableOpacity, View } from 'react-native'

const newOrderSound = require('../assets/sounds/new-order.mp3')

export default function NewOrdersScreen() {

    const player = useAudioPlayer(newOrderSound)
    const navigation = useRouter()

    const soundEnabled = useSettings()?.soundEnabled

    useEffect(() => {
        if (!soundEnabled) return
        player.loop = true
        player.play()
    }, [player, soundEnabled])

    const dismiss = () => {
        player.pause()
        player.seekTo(0)

        navigation.back()
    }

    return (
        <View className="h-screen w-full bg-green-800">
            <TouchableOpacity
                className="w-full h-full justify-center items-center"
                onPress={dismiss}>
                <Text className="text-white text-3xl font-extrabold">New Order!</Text>
                <Text className="text-gray-300 text-sm">Tap to dismiss</Text>
            </TouchableOpacity>
        </View>
    )
}