import { CANCEL, showDialog } from '@/lib/dialog'
import { nextStep } from '@/lib/orderInfo'
import { removeOrder, saveStatus, showStatus, undoStatus } from '@/lib/orders'
import { hideToast, showProblem, showToast } from '@/lib/toast'
import { printOrder } from '@/services/sunmiPrinter'
import { AppState } from 'react-native'

// What staff can do with an order, with the questions and messages that go with it.

const UNDO_FOR = 5_000

/**
 * Moves an order on to its next status. It moves straight away, but the customer is told by the
 * server, so the server isn't until there has been time to undo it.
 */
export function moveOn(order) {
    const step = nextStep(order)
    showStatus(order.id, step.status)

    const send = async () => {
        try {
            await saveStatus(order.id, step.status)
        } catch (error) {
            showToast({
                text: `Order #${order.id} wasn't changed. ${error.message}`,
                icon: 'alert-circle-outline',
                tone: 'danger',
                action: { title: 'Try again', onPress: () => moveOn(order) },
                duration: 10_000
            })
        }
    }

    showToast({
        text: `#${order.id} is ${step.done}`,
        icon: step.icon,
        action: { title: 'Undo', onPress: () => undoStatus(order.id) },
        duration: UNDO_FOR,
        onGone: send
    })
}

// Someone leaving the app won't be pressing Undo, and it may not get another chance to send it.
AppState.addEventListener('change', state => { if (state !== 'active') hideToast() })

export function askToCancel(order, onCancelled) {
    showDialog({
        icon: 'trash-can-outline',
        tone: 'danger',
        title: `Cancel order #${order.id}?`,
        text: `${order.customer_name}'s order will be deleted, and can't be brought back.`,
        actions: [
            {
                title: 'Cancel the order',
                variant: 'danger',
                onPress: () => {
                    onCancelled?.()
                    removeOrder(order.id)
                        .then(() => showToast({ text: `Order #${order.id} was cancelled`, icon: 'trash-can-outline' }))
                        .catch(error => showProblem(`Order #${order.id} wasn't cancelled. ${error.message}`))
                }
            },
            { ...CANCEL, title: 'Keep it' }
        ]
    })
}

/** Asks which copy to print, then calls onChoose with { kitchen, customer }. */
export function askWhichCopy(title, onChoose) {
    showDialog({
        icon: 'printer',
        title,
        text: 'Which copy do you need?',
        actions: [
            { title: 'Kitchen', icon: 'chef-hat', variant: 'soft', onPress: () => onChoose({ kitchen: 1, customer: 0 }) },
            { title: 'Customer', icon: 'account', variant: 'soft', onPress: () => onChoose({ kitchen: 0, customer: 1 }) },
            { title: 'Both', icon: 'content-copy', variant: 'soft', onPress: () => onChoose({ kitchen: 1, customer: 1 }) },
            CANCEL
        ]
    })
}

export function askToPrint(order) {
    askWhichCopy(`Print order #${order.id}`, copies => {
        printOrder(order, copies).catch(error => showProblem(`Order #${order.id} didn't print. ${error.message}`))
    })
}
