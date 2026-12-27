import { createStore } from '@/lib/createStore'
import AsyncStorage from '@react-native-async-storage/async-storage'

const STORAGE_KEY = 'settings'

export const MIN_COPIES = 0
export const MAX_COPIES = 5

const DEFAULTS = {
    autoPrint: true,
    kitchenCopies: 1,
    customerCopies: 1,
    soundEnabled: true,
    theme: 'auto' // or 'light' or 'dark'
}

const store = createStore(DEFAULTS)
let loading = null

/** This device's settings, saved across restarts. Read once, as the app opens. */
export function loadSettings() {
    loading ??= AsyncStorage.getItem(STORAGE_KEY)
        .then(saved => store.set({ ...DEFAULTS, ...JSON.parse(saved) }))
        .catch(error => console.log('Failed to read settings, using defaults', error))
    return loading
}

export async function getSettings() {
    await loadSettings()
    return store.get()
}

export async function updateSettings(changes) {
    await loadSettings()
    store.set({ ...store.get(), ...changes })
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(store.get()))
}

export const useSettings = store.use
