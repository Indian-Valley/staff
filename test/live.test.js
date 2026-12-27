// Each test is the app opening, with a pretend connection that the test speaks through.

const order = (id, status = 'PENDING') => ({ id, status, customer: null, address: null })
let connections, today, settings, live, orders, startSound, stopSound, printNewArrivals, stop

const settle = () => jest.advanceTimersByTimeAsync(0)
const seconds = number => jest.advanceTimersByTimeAsync(number * 1_000)
const latest = () => connections.at(-1)

beforeEach(async () => {
    jest.useFakeTimers()
    jest.resetModules()
    connections = []
    today = [order(1)]
    settings = { soundEnabled: true }
    startSound = jest.fn()
    stopSound = jest.fn()
    printNewArrivals = jest.fn()

    jest.doMock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'))
    jest.doMock('@/lib/auth', () => ({ getAccessToken: async () => 'token' }))
    jest.doMock('@/lib/settings', () => ({ getSettings: async () => settings }))
    jest.doMock('@/services/alertSound', () => ({ startSound, stopSound }))
    jest.doMock('@/services/autoPrint', () => ({ printNewArrivals }))
    jest.doMock('@/apiManager/apiManager', () => ({
        __esModule: true,
        default: {
            getTodayOrders: jest.fn(async () => {
                if (!today) throw new Error('Offline')
                return today
            }),
            events: jest.fn(() => {
                const listeners = {}
                const connection = {
                    open: true,
                    say: (type, event = {}) => listeners[type]?.(event),
                    tell: message => connection.say('message', { data: JSON.stringify(message) }),
                    addEventListener: (type, listener) => { listeners[type] = listener },
                    removeAllEventListeners: () => Object.keys(listeners).forEach(type => delete listeners[type]),
                    close: () => { connection.open = false }
                }
                connections.push(connection)
                return connection
            })
        }
    }))
    live = require('@/services/live')
    orders = require('@/lib/orders')
    stop = live.goLive()
    await settle()
    latest().say('open')
})

afterEach(() => {
    stop()
    orders.clearOrders()
    jest.useRealTimers()
})

const alerted = () => live.arrivedOrders().map(({ id }) => id)

test('orders that were there already are listed without an alert', () => {
    expect(orders.getOrders()).toHaveLength(1)
    expect(alerted()).toEqual([])
    expect(startSound).not.toHaveBeenCalled()
})

test('a new order is shown, rung for and printed without waiting for the server', async () => {
    today = null // it can't be asked
    latest().tell({ type: 'NEW_ORDER', order: order(2) })
    expect(orders.getOrders().map(({ id }) => id)).toEqual([2, 1])
    expect(alerted()).toEqual([2])
    expect(printNewArrivals).toHaveBeenCalled()
    await settle()
    expect(startSound).toHaveBeenCalledTimes(1)
})

test('one that came without its details is fetched', async () => {
    today = [order(2), order(1)]
    latest().tell({ type: 'NEW_ORDER' })
    await settle()
    expect(alerted()).toEqual([2])
})

test('each order is only announced once, and tapping stops the sound', async () => {
    today = [order(2), order(1)]
    latest().tell({ type: 'NEW_ORDER', order: order(2) })
    await settle()
    live.acknowledgeArrivals()
    expect(stopSound).toHaveBeenCalled()
    await seconds(60)
    expect(alerted()).toEqual([])
    expect(startSound).toHaveBeenCalledTimes(1)
})

test('with the sound turned off there is still an alert', async () => {
    settings = { soundEnabled: false }
    latest().tell({ type: 'NEW_ORDER', order: order(2) })
    await settle()
    expect(alerted()).toEqual([2])
    expect(startSound).not.toHaveBeenCalled()
})

test('an order missed by the connection is found within a minute', async () => {
    today = [order(2), order(1)]
    await seconds(60)
    expect(alerted()).toEqual([2])
})

test('a lost connection is opened again, and orders from in between are found', async () => {
    latest().say('error')
    expect(connections[0].open).toBe(false)
    today = [order(2), order(1)]
    await seconds(2)
    expect(connections).toHaveLength(2)
    latest().say('open')
    await settle()
    expect(alerted()).toEqual([2])
})

test('staff are only told about a connection that stays lost', async () => {
    latest().say('error')
    await seconds(4)
    expect(live.isConnected()).toBe(true)
    latest().say('error')
    await seconds(2)
    expect(live.isConnected()).toBe(false)
    await seconds(2) // each try waits longer than the one before
    latest().say('open')
    expect(live.isConnected()).toBe(true)
})

test('a connection that has gone quiet is replaced, but not one that is just idle', async () => {
    for (let i = 0; i < 6; i++) {
        latest().tell({ type: 'PING' })
        await seconds(20)
    }
    expect(connections).toHaveLength(1)
    await seconds(35)
    expect(connections).toHaveLength(2)
})

test('it stops when someone signs out', async () => {
    stop()
    await seconds(120)
    expect(connections).toHaveLength(1)
    expect(connections[0].open).toBe(false)
})
