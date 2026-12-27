import { createStore } from '@/lib/createStore'

// The printer has no cutter and can't sense paper being torn, so receipts printed back to back
// come out as one strip. Before printing again, staff confirm they have torn off the last receipt.

// After this long the last receipt is assumed to be gone, so an order that arrives on its own
// prints without anyone having to tap.
const ASSUME_TORN_AFTER = 60_000

let lastPrintedAt = null
const waiting = createStore(null) // { message, resolve } while a receipt is held back

export function receiptPrinted() {
    lastPrintedAt = Date.now()
}

/**
 * Resolves once it is fine to print again.
 * @param {string} message - tells staff what is printing next
 */
export function waitForTearOff(message) {
    if (lastPrintedAt === null || Date.now() - lastPrintedAt > ASSUME_TORN_AFTER) return Promise.resolve()
    return new Promise(resolve => waiting.set({ message, resolve }))
}

export function confirmTornOff() {
    const held = waiting.get()
    lastPrintedAt = null
    waiting.set(null)
    held?.resolve()
}

/** What is waiting to print ({ message }), or null. */
export const useTearOffPrompt = waiting.use
