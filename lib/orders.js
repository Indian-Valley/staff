import ApiManager from '@/apiManager/apiManager'
import { createStore } from '@/lib/createStore'
import { STATUSES } from '@/lib/orderInfo'
import AsyncStorage from '@react-native-async-storage/async-storage'

// Today's orders, shared by every page. What staff do shows straight away, before the server has
// answered, and an order that hasn't changed stays the same object, so only the ones that have are
// drawn again.

const SAVED_KEY = 'orders.today'
const SAVE_AFTER = 1_000

const NO_LISTS = Object.fromEntries(STATUSES.map(({ status }) => [status, []]))

/**
 * `orders` is newest first and `lists` has them by status. `loaded` is false until there's anything
 * to show, and `problem` says why they couldn't be loaded, if they couldn't.
 */
const store = createStore({ orders: [], lists: NO_LISTS, loaded: false, problem: null })

export const useOrders = store.use
export const getOrders = () => store.get().orders

let known = [] // as the server last gave them

// What has happened here that the server's last answer may not have in it: order id → { added,
// status, removed, since }. `since` is when the server knew, or Infinity while it doesn't yet.
const local = new Map()

// Counts up with every question to the server and everything done here, to tell which came first.
let clock = 0
let answered = 0 // the latest question that has had an answer
let upToDate = false

const note = (id, change, since = ++clock) => local.set(id, { ...local.get(id), ...change, since })

const contact = ({ customer, address }) => JSON.stringify([customer, address])
const isSame = (a, b) => a.status === b.status && contact(a) === contact(b)
const isSameList = (a, b) => a.length === b.length && a.every((order, i) => order === b[i])

/** Puts together what the server knows and what has happened here. */
function show(changes) {
    const before = store.get()
    const shown = new Map(before.orders.map(order => [order.id, order]))
    const ids = new Set(known.map(({ id }) => id))
    const added = [...local.values()].filter(change => change.added && !ids.has(change.added.id)).map(change => change.added)

    let orders = [...known, ...added]
        .filter(({ id }) => !local.get(id)?.removed)
        .map(order => {
            const status = local.get(order.id)?.status ?? order.status
            const latest = status === order.status? order : { ...order, status }
            const last = shown.get(order.id)
            return last && isSame(last, latest)? last : latest
        })
        .sort((a, b) => b.id - a.id)
    if (isSameList(orders, before.orders)) orders = before.orders

    const lists = orders === before.orders? before.lists : Object.fromEntries(STATUSES.map(({ status }) => {
        const list = orders.filter(order => order.status === status)
        return [status, isSameList(list, before.lists[status])? before.lists[status] : list]
    }))

    store.set({ ...before, ...changes, orders, lists })
    if (orders !== before.orders) saveSoon()
}

let saving
function saveSoon() {
    clearTimeout(saving)
    saving = setTimeout(() => {
        AsyncStorage.setItem(SAVED_KEY, JSON.stringify({ day: new Date().toDateString(), orders: getOrders() }))
            .catch(error => console.log('Failed to save the orders', error))
    }, SAVE_AFTER)
}

/** Shows today's orders as they were when the app was last open, until the server answers. */
export async function loadSavedOrders() {
    try {
        const saved = JSON.parse(await AsyncStorage.getItem(SAVED_KEY))
        if (saved?.day !== new Date().toDateString() || upToDate) return
        known = saved.orders
        show({ loaded: true })
    } catch (error) {
        console.log('Failed to read the saved orders', error)
    }
}

/** Loads today's orders again. Throws if it can't, and the ones there already stay. */
export async function refreshOrders() {
    const asked = ++clock
    try {
        const latest = await ApiManager.getTodayOrders()
        if (asked < answered) return // the answer to a later question got here first
        answered = asked
        upToDate = true
        known = latest
        for (const [id, { since }] of local) if (since < asked) local.delete(id)
        show({ loaded: true, problem: null })
    } catch (error) {
        if (asked > answered) show({ problem: error.message })
        throw error
    }
}

/** Whether the server has given its orders since the app opened. */
export const isUpToDate = () => upToDate

/** An order that has just been placed. */
export function addOrder(order) {
    note(order.id, { added: order })
    show({ loaded: true })
}

/** Shows an order as having this status. The server isn't told: see saveStatus. */
export function showStatus(id, status) {
    note(id, { status }, Infinity)
    show()
}

/** Puts an order back to the status the server has for it. */
export function undoStatus(id) {
    note(id, { status: undefined })
    show()
}

// One at a time, so that two changes to an order can't reach the server the wrong way round.
let saves = Promise.resolve()

/** Tells the server, which tells the customer. If that fails, the order goes back to how it was. */
export function saveStatus(id, status) {
    // It may have been moved on again by the time the server answers.
    const isStill = () => local.get(id)?.status === status

    const save = saves.then(async () => {
        try {
            await ApiManager.updateOrderStatus(id, status)
            known = known.map(order => order.id === id? { ...order, status } : order)
            if (isStill()) note(id, { status })
        } catch (error) {
            if (isStill()) undoStatus(id)
            throw error
        }
    })
    saves = save.catch(() => {})
    return save
}

/** Cancelling an order deletes it. It comes back if the server can't be told. */
export async function removeOrder(id) {
    note(id, { removed: true }, Infinity)
    show()
    try {
        await ApiManager.deleteOrder(id)
        note(id, { removed: true })
    } catch (error) {
        note(id, { removed: false })
        show()
        throw error
    }
}

/** Signed out: nothing should be left for whoever signs in next. */
export function clearOrders() {
    clearTimeout(saving)
    known = []
    local.clear()
    answered = ++clock // so an answer that's still on its way is ignored
    upToDate = false
    store.set({ orders: [], lists: NO_LISTS, loaded: false, problem: null })
    AsyncStorage.removeItem(SAVED_KEY).catch(() => {})
}
