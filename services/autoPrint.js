import AsyncStorage from '@react-native-async-storage/async-storage'
import ApiManager from '@/apiManager/apiManager'
import { getSettings } from '@/lib/settings'
import { printOrderReceipt } from '@/services/sunmiPrinter'

// IDs of recent orders this device has already dealt with, so that restarting the app or
// reconnecting never prints an order twice.
const STORAGE_KEY = 'autoPrint.handledOrders'
const MAX_REMEMBERED = 500

// Copies already printed of an order that isn't finished ({ id, copies }), so that if the app closes
// part way through, only the missing copies are printed when it reopens.
const PROGRESS_KEY = 'autoPrint.progress'

async function loadHandled() {
    const saved = await AsyncStorage.getItem(STORAGE_KEY)
    return saved? JSON.parse(saved) : null
}

function saveHandled(ids) {
    return AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(ids.slice(-MAX_REMEMBERED)))
}

async function printOrder(order, copies) {
    const customerRes = await ApiManager.getOrderCustomerDetails(order.id)
    if (!customerRes.success) throw new Error(customerRes.error)

    let address = null
    if (order.is_delivery) {
        const addressRes = await ApiManager.getAddress(order.delivery_address)
        if (!addressRes.success) throw new Error(addressRes.error)
        address = addressRes.data
    }

    const progress = JSON.parse(await AsyncStorage.getItem(PROGRESS_KEY))
    let printed = progress?.id === order.id? progress.copies : 0

    await printOrderReceipt(order, address, customerRes.data, copies, {
        skip: printed,
        onCopyPrinted: () => {
            printed += 1
            return AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify({ id: order.id, copies: printed }))
        }
    })
}

async function printNewOrders() {
    const res = await ApiManager.getTodayOrders()
    if (!res.success) throw new Error(res.error)

    // Oldest first, so receipts come out in the order they were placed.
    const orders = [...res.data].sort((a, b) => a.id - b.id)
    let handled = await loadHandled()

    // First run on this device: don't print everything already placed today.
    if (!handled) {
        await saveHandled(orders.map(order => order.id))
        return
    }

    const unhandled = orders.filter(order => !handled.includes(order.id))
    let failure = null

    for (const order of unhandled) {
        const { autoPrint, kitchenCopies, customerCopies } = await getSettings()

        // With auto print off, orders still count as handled so that turning it back on
        // doesn't print a backlog.
        if (autoPrint && order.status === 'PENDING') {
            try {
                await printOrder(order, { kitchen: kitchenCopies, customer: customerCopies })
            } catch (error) {
                // Left unhandled, so it is retried on the next check.
                console.log(`Auto print failed for order ${order.id}`, error)
                failure ??= new Error(`Order #${order.id}: ${error?.message ?? error}`)
                continue
            }
        }

        handled = [...handled, order.id]
        await saveHandled(handled)
    }

    if (failure) throw failure
}

// One check at a time: overlapping checks would print the same order twice.
let queue = Promise.resolve()
let nextCheck = null // queued but not started

/**
 * Print every order placed today that this device hasn't printed yet. Rejects if any of them
 * couldn't be printed; those are retried the next time this is called.
 */
export function checkForNewOrders() {
    // A check can take a while when receipts are waiting to be torn off. One queued check is enough:
    // it loads the orders when it starts, so it finds everything placed in the meantime.
    if (nextCheck) return nextCheck

    nextCheck = queue.then(() => {
        nextCheck = null
        return printNewOrders()
    })
    queue = nextCheck.catch(() => {})
    return nextCheck
}
