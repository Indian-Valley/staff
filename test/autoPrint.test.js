// Each test is a till being switched on: nothing is remembered but what's saved on the device.

const order = (id, status = 'PENDING') => ({ id, status, customer: null, address: null })
let storage, orders, printOrder, printNewArrivals, settings

function switchOn() {
    jest.resetModules()
    jest.doMock('@react-native-async-storage/async-storage', () => ({
        __esModule: true,
        default: {
            getItem: async key => storage[key] ?? null,
            setItem: async (key, value) => { storage[key] = value },
            removeItem: async key => { delete storage[key] }
        }
    }))
    jest.doMock('@/lib/orders', () => ({ getOrders: () => orders, isUpToDate: () => true, refreshOrders: jest.fn() }))
    jest.doMock('@/lib/settings', () => ({ getSettings: async () => settings }))
    printOrder = jest.fn(async (order, copies, { skip = 0, onCopyPrinted }) => {
        for (let i = skip; i < copies.kitchen + copies.customer; i++) await onCopyPrinted()
    })
    jest.doMock('@/services/sunmiPrinter', () => ({ printOrder }))
    printNewArrivals = require('@/services/autoPrint').printNewArrivals
}

const printed = () => printOrder.mock.calls.map(([{ id }]) => id)

beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {})
    storage = {}
    orders = [order(2), order(1)]
    settings = { autoPrint: true, kitchenCopies: 1, customerCopies: 1 }
    switchOn()
})

test('orders from before the app was first opened are not printed', async () => {
    await printNewArrivals()
    expect(printed()).toEqual([])
})

test('new orders print once, oldest first, even after a restart', async () => {
    await printNewArrivals()
    orders = [order(4), order(3), ...orders]
    await printNewArrivals()
    await printNewArrivals()
    expect(printed()).toEqual([3, 4])
    switchOn()
    await printNewArrivals()
    expect(printed()).toEqual([])
})

test('one that could not print is tried again, and the others still print', async () => {
    await printNewArrivals()
    orders = [order(4), order(3), ...orders]
    printOrder.mockRejectedValueOnce(new Error('Out of paper'))
    await printNewArrivals()
    expect(printed()).toEqual([3, 4])
    await printNewArrivals()
    expect(printed()).toEqual([3, 4, 3])
})

test('only the missing copies print if the app closed part way through', async () => {
    await printNewArrivals()
    orders = [order(3), ...orders]
    printOrder.mockImplementationOnce(async (order, copies, { onCopyPrinted }) => {
        await onCopyPrinted()
        throw new Error('The app closed')
    })
    await printNewArrivals()
    switchOn()
    await printNewArrivals()
    expect(printOrder.mock.calls[0][2].skip).toBe(1)
})

test('with it turned off nothing prints, now or once it is turned back on', async () => {
    await printNewArrivals()
    settings = { ...settings, autoPrint: false }
    orders = [order(3), ...orders]
    await printNewArrivals()
    settings = { ...settings, autoPrint: true }
    await printNewArrivals()
    expect(printed()).toEqual([])
})

test('orders that are already being dealt with are not printed', async () => {
    await printNewArrivals()
    orders = [order(3, 'DELIVERING'), ...orders]
    await printNewArrivals()
    expect(printed()).toEqual([])
})
