import { createAudioPlayer, setAudioModeAsync } from 'expo-audio'

let player = null

/** Gets the new order sound ready, so that it plays the moment it's needed. */
export async function prepareSound() {
    if (player) return
    player = createAudioPlayer(require('@/assets/sounds/new-order.mp3'))
    player.loop = true
    try {
        await setAudioModeAsync({ interruptionMode: 'mixWithOthers', playsInSilentMode: true })
    } catch (error) {
        console.log('Failed to set up the sound', error)
    }
}

/** Plays until it's stopped. */
export const startSound = () => player?.play()

export function stopSound() {
    if (!player?.playing) return
    player.pause()
    player.seekTo(0)
}
