import { createStore } from '@/lib/createStore'

// What staff are looking at: one of the four lists on the Orders page, and the order they've
// opened, which comes up over whichever page they opened it from.

const list = createStore('PENDING')
const opened = createStore(null)

export const showList = list.set
export const useChosenList = list.use

export const openOrder = opened.set
export const closeOrder = () => opened.set(null)

/** The opened order, as it was when it was opened, or null. */
export const useOpenedOrder = opened.use
