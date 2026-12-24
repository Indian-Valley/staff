import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useState } from 'react'

const STORAGE_KEY = 'settings'

export const MIN_COPIES = 0
export const MAX_COPIES = 5

const DEFAULTS = {
    autoPrint: true,
    kitchenCopies: 1,
    customerCopies: 1,
    soundEnabled: true
}

let current = null
let loading = null
const listeners = new Set()

// Settings for this device, saved across restarts.
export function getSettings() {
    if (current) return Promise.resolve(current)
    loading ??= AsyncStorage.getItem(STORAGE_KEY)
        .then(saved => ({ ...DEFAULTS, ...(saved? JSON.parse(saved) : {}) }))
        .catch(err => {
            console.log('Failed to read settings, using defaults', err)
            return { ...DEFAULTS }
        })
        // Keep anything changed while the saved settings were still being read.
        .then(settings => (current ??= settings))
    return loading
}

export async function updateSettings(changes) {
    current = { ...(await getSettings()), ...changes }
    listeners.forEach(listener => listener(current))
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(current))
}

// The current settings, or null until they have been read.
export function useSettings() {
    const [settings, setSettings] = useState(current)

    useEffect(() => {
        let mounted = true
        listeners.add(setSettings)
        getSettings().then(loaded => { if (mounted) setSettings(loaded) })
        return () => {
            mounted = false
            listeners.delete(setSettings)
        }
    }, [])

    return settings
}
