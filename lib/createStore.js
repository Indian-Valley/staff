import { useSyncExternalStore } from 'react'

const itself = value => value

/**
 * A value kept outside React: any code can get() and set() it, and components follow it with use().
 * Give use() a function to follow one part of it, and only changes to that part draw it again.
 */
export function createStore(initial) {
    let value = initial
    const listeners = new Set()

    const subscribe = listener => {
        listeners.add(listener)
        return () => listeners.delete(listener)
    }

    return {
        get: () => value,
        set: next => {
            value = next
            listeners.forEach(listener => listener())
        },
        subscribe,
        use: (pick = itself) => useSyncExternalStore(subscribe, () => pick(value))
    }
}
