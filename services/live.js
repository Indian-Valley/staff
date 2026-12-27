import ApiManager from '@/apiManager/apiManager'
import { getAccessToken } from '@/lib/auth'
import { createStore } from '@/lib/createStore'
import { addOrder, getOrders, refreshOrders } from '@/lib/orders'
import { getSettings } from '@/lib/settings'
import { startSound, stopSound } from '@/services/alertSound'
import { printNewArrivals } from '@/services/autoPrint'
import { AppState } from 'react-native'

// Keeps up with the server for as long as someone is signed in: new orders arrive over an open
// connection. The orders are also loaded regularly, so that none can be missed if it fails.

const REFRESH_EVERY = 60_000
const SILENCE_MEANS_LOST = 50_000 // the server says something at least every 20 seconds
const FIRST_RETRY = 2_000
const LAST_RETRY = 30_000
const WARN_AFTER = 5_000 // a connection that's soon back isn't worth mentioning

const connected = createStore(true) // until it turns out not to be
export const useConnected = connected.use
export const isConnected = connected.get

// ── The alert ──

const arrivals = createStore([])
let newestSeen = null // the highest order number so far

/** Orders that have arrived and that nobody has acknowledged yet, newest first. */
export const useArrivals = arrivals.use
export const arrivedOrders = arrivals.get

export function acknowledgeArrivals() {
    stopSound()
    arrivals.set([])
}

async function announceArrivals() {
    const orders = getOrders()
    const arrived = newestSeen === null? [] : orders.filter(({ id, status }) => id > newestSeen && status === 'PENDING')
    newestSeen = Math.max(newestSeen ?? 0, ...orders.map(({ id }) => id))
    if (arrived.length === 0) return

    arrivals.set([...arrived, ...arrivals.get()])
    if ((await getSettings()).soundEnabled) startSound()
}

// ── Keeping up ──

/** Loads today's orders, then announces and prints any that are new. Throws if it can't. */
export async function checkForOrders() {
    await refreshOrders()
    announceArrivals()
    printNewArrivals()
}

// If it fails, the Orders page says so, and it's tried again soon.
const catchUp = () => checkForOrders().catch(() => {})

function orderPlaced(order) {
    if (order) {
        addOrder(order)
        announceArrivals()
        printNewArrivals()
    }
    // To be sure, and in case the server couldn't send the order along.
    catchUp()
}

/** Starts keeping up. Gives a function that stops it. */
export function goLive() {
    let stopped = false
    let opened = false
    let source = null
    let retryDelay = FIRST_RETRY
    let retryTimer = null
    let silenceTimer = null
    let warnTimer = null

    const disconnect = () => {
        clearTimeout(silenceTimer)
        source?.removeAllEventListeners()
        source?.close()
        source = null
    }

    // The connection can't change its token, so it's opened again with a fresh one after any
    // problem: it dropped, or the token ran out.
    const reconnect = () => {
        disconnect()
        if (stopped) return
        warnTimer ??= setTimeout(() => connected.set(false), WARN_AFTER)
        clearTimeout(retryTimer)
        retryTimer = setTimeout(connect, retryDelay)
        retryDelay = Math.min(retryDelay * 2, LAST_RETRY)
    }

    const listen = () => {
        clearTimeout(silenceTimer)
        silenceTimer = setTimeout(reconnect, SILENCE_MEANS_LOST)
    }

    const connect = async () => {
        const token = await getAccessToken()
        if (stopped || !token) return // signed out: the root layout goes back to the sign-in page

        disconnect()
        source = ApiManager.events(token)
        source.addEventListener('error', reconnect)
        source.addEventListener('open', () => {
            retryDelay = FIRST_RETRY
            clearTimeout(warnTimer)
            warnTimer = null
            connected.set(true)
            if (opened) catchUp() // with whatever happened while it was closed
            opened = true
        })
        source.addEventListener('message', ({ data }) => {
            listen()
            const { type, order } = JSON.parse(data)
            if (type === 'NEW_ORDER') orderPlaced(order)
        })
        listen()
    }

    newestSeen = getOrders()[0]?.id ?? null // from when the app was last open
    connect()
    catchUp()
    const refreshTimer = setInterval(catchUp, REFRESH_EVERY)
    const appState = AppState.addEventListener('change', state => { if (state === 'active') catchUp() })

    return () => {
        stopped = true
        disconnect()
        clearTimeout(retryTimer)
        clearTimeout(warnTimer)
        clearInterval(refreshTimer)
        appState.remove()
        connected.set(true)
        acknowledgeArrivals()
    }
}
