import { createStore } from '@/lib/createStore'

const DURATION = 4_000

const current = createStore(null)
let timer = null

/**
 * A short message along the bottom: { text, icon, tone, action: { title, onPress }, duration }. It
 * takes the place of the one before. `onGone` is called once it has gone, unless its action was used.
 */
export function showToast({ duration = DURATION, ...toast }) {
    hideToast()
    current.set({ ...toast, key: Date.now() })
    timer = setTimeout(hideToast, duration)
}

export const showProblem = text => showToast({ text, icon: 'alert-circle-outline', tone: 'danger', duration: 7_000 })

export function hideToast() {
    clearTimeout(timer)
    const { onGone } = current.get() ?? {}
    current.set(null)
    onGone?.()
}

export function pressToastAction() {
    clearTimeout(timer)
    const { action } = current.get() ?? {}
    current.set(null)
    action?.onPress()
}

export const useToast = () => current.use()
