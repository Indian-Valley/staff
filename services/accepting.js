import ApiManager from '@/apiManager/apiManager'
import { createStore } from '@/lib/createStore'
import { CANCEL, showDialog } from '@/lib/dialog'
import { showProblem, showToast } from '@/lib/toast'

// Whether customers can place orders. It's the same for every till, so pages that show it check it
// each time they're opened.

const store = createStore({ accepting: null, saving: false })

/** `accepting` is null until the server has said. */
export const useAccepting = store.use

export async function checkAccepting() {
    try {
        const accepting = await ApiManager.getAcceptingOrders()
        if (!store.get().saving) store.set({ accepting, saving: false })
    } catch (error) {
        console.log('Failed to check whether orders are accepted', error)
    }
}

async function save(accepting) {
    const before = store.get()
    store.set({ accepting, saving: true })
    try {
        await ApiManager.setAcceptingOrders(accepting)
        store.set({ accepting, saving: false })
        showToast(accepting?
            { text: 'Customers can order again', icon: 'storefront' } :
            { text: 'New orders are paused', icon: 'pause' })
    } catch (error) {
        store.set(before)
        showProblem(`Orders weren't ${accepting? 'resumed' : 'paused'}. ${error.message}`)
    }
}

/** Pauses new orders or starts them again. Pausing is confirmed first. */
export function changeAccepting(accepting) {
    if (accepting) return save(true)
    showDialog({
        icon: 'pause',
        tone: 'danger',
        title: 'Pause new orders?',
        text: 'Customers won\'t be able to order until you turn this back on.',
        actions: [{ title: 'Pause orders', variant: 'danger', onPress: () => save(false) }, CANCEL]
    })
}
