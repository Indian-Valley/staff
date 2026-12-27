import { createStore } from '@/lib/createStore'
import { getOrders, isUpToDate, refreshOrders } from '@/lib/orders'
import { getSettings } from '@/lib/settings'
import { printOrder } from '@/services/sunmiPrinter'
import AsyncStorage from '@react-native-async-storage/async-storage'

// IDs of recent orders this device has already dealt with, so that restarting the app or
// reconnecting never prints an order twice.
const STORAGE_KEY = 'autoPrint.handledOrders'
const MAX_REMEMBERED = 500

// Copies already printed of an order that isn't finished ({ id, copies }), so that if the app closes
// part way through, only the missing copies are printed when it reopens.
const PROGRESS_KEY = 'autoPrint.progress'

const problem = createStore(null)

/** Why the last new order didn't print ({ order, message }), or null if it did. */
export const usePrintProblem = problem.use

const load = async key => JSON.parse(await AsyncStorage.getItem(key))
const save = (key, value) => AsyncStorage.setItem(key, JSON.stringify(value))

async function printCopies(order, copies) {
    const progress = await load(PROGRESS_KEY)
    let printed = progress?.id === order.id? progress.copies : 0

    await printOrder(order, copies, {
        skip: printed,
        onCopyPrinted: () => {
            printed += 1
            return save(PROGRESS_KEY, { id: order.id, copies: printed })
        }
    })
}

async function printNewOrders() {
    if (!isUpToDate()) await refreshOrders()

    let handled = await load(STORAGE_KEY)

    // First run on this device: don't print everything already placed today.
    if (!handled) return save(STORAGE_KEY, getOrders().map(order => order.id))

    // Oldest first, so receipts come out in the order they were placed.
    const unhandled = getOrders().filter(order => !handled.includes(order.id)).reverse()
    let failure = null

    for (const order of unhandled) {
        const { autoPrint, kitchenCopies, customerCopies } = await getSettings()

        // With auto print off, orders still count as handled so that turning it back on
        // doesn't print a backlog.
        if (autoPrint && order.status === 'PENDING') {
            try {
                await printCopies(order, { kitchen: kitchenCopies, customer: customerCopies })
            } catch (error) {
                // Left unhandled, so it is retried on the next check.
                console.log(`Auto print failed for order ${order.id}`, error)
                failure ??= { order, message: error.message }
                continue
            }
        }

        handled = [...handled, order.id]
        await save(STORAGE_KEY, handled.slice(-MAX_REMEMBERED))
    }

    problem.set(failure)
}

// One check at a time: overlapping checks would print the same order twice.
let queue = Promise.resolve()
let nextCheck = null // queued but not started

/**
 * Prints every order placed today that this device hasn't printed yet. Any that can't be printed
 * are tried again the next time this is called; usePrintProblem says why.
 */
export function printNewArrivals() {
    // A check can take a while when receipts are waiting to be torn off. One queued check is enough:
    // it looks at the orders when it starts, so it finds everything placed in the meantime.
    if (nextCheck) return nextCheck

    nextCheck = queue.then(() => {
        nextCheck = null
        return printNewOrders()
    })
    queue = nextCheck.catch(error => console.log('Could not check for orders to print', error))
    return queue
}
