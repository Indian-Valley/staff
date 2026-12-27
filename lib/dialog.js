import { createStore } from '@/lib/createStore'

const waiting = createStore([])
let count = 0

/**
 * Tells or asks staff something, in the app's own style: { icon, tone, title, text, actions }.
 * `actions` are the buttons, from top to bottom: { title, icon, variant, onPress }. Without any
 * there's just an OK. Tapping beside it or going back closes it too.
 */
export function showDialog(dialog) {
    if (waiting.get().some(({ title }) => title === dialog.title)) return // the same thing went wrong twice
    waiting.set([...waiting.get(), { ...dialog, key: ++count }])
}

export const closeDialog = () => waiting.set(waiting.get().slice(1))

export const CANCEL = { title: 'Cancel', variant: 'plain' }

/** The dialog to show now. The others wait until it's closed. */
export const useDialog = () => waiting.use(dialogs => dialogs[0])
