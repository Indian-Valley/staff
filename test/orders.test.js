import ApiManager from '@/apiManager/apiManager'
import { addOrder, clearOrders, getOrders, refreshOrders, removeOrder, saveStatus, showStatus, undoStatus } from '@/lib/orders'

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'))
jest.mock('@/apiManager/apiManager')

const order = (id, status = 'PENDING') => ({ id, status, customer: { tel: '1' }, address: null })
const shown = () => getOrders().map(({ id, status }) => `${id} ${status}`)

/** A request that's answered when the test says so. */
function later() {
    let answer, fail
    const promise = new Promise((resolve, reject) => { answer = resolve; fail = reject })
    return { promise, answer, fail }
}

const load = async orders => {
    ApiManager.getTodayOrders.mockResolvedValueOnce(orders)
    await refreshOrders()
}

beforeEach(() => {
    clearOrders()
    Object.values(ApiManager).forEach(request => request.mockReset())
})

afterAll(clearOrders)

test('an order that has not changed stays the same object', async () => {
    await load([order(2), order(1)])
    const [second, first] = getOrders()
    await load([order(2, 'DELIVERING'), order(1)])
    expect(getOrders()[1]).toBe(first)
    expect(getOrders()[0]).not.toBe(second)

    const before = getOrders()
    await load([order(2, 'DELIVERING'), order(1)])
    expect(getOrders()).toBe(before)
})

test('a new order is shown before the server lists it, and only once afterwards', async () => {
    await load([order(1)])
    addOrder(order(2))
    expect(shown()).toEqual(['2 PENDING', '1 PENDING'])
    await load([order(2), order(1)])
    expect(shown()).toEqual(['2 PENDING', '1 PENDING'])
})

test('a new order stays when an answer from just before it arrives', async () => {
    const { promise, answer } = later()
    ApiManager.getTodayOrders.mockReturnValueOnce(promise)
    const refresh = refreshOrders()
    addOrder(order(2))
    answer([order(1)])
    await refresh
    expect(shown()).toEqual(['2 PENDING', '1 PENDING'])
})

test('a change shows at once, and survives a refresh while it can still be undone', async () => {
    await load([order(1)])
    showStatus(1, 'DELIVERING')
    expect(shown()).toEqual(['1 DELIVERING'])
    await load([order(1)])
    expect(shown()).toEqual(['1 DELIVERING'])
    undoStatus(1)
    expect(shown()).toEqual(['1 PENDING'])
    expect(ApiManager.updateOrderStatus).not.toHaveBeenCalled()
})

test('a saved change stays until the server lists it', async () => {
    await load([order(1)])
    const { promise, answer } = later()
    ApiManager.getTodayOrders.mockReturnValueOnce(promise)
    const refresh = refreshOrders() // asked before the change, answered after it
    ApiManager.updateOrderStatus.mockResolvedValueOnce({})
    showStatus(1, 'DELIVERING')
    await saveStatus(1, 'DELIVERING')
    answer([order(1)])
    await refresh
    expect(shown()).toEqual(['1 DELIVERING'])
    await load([order(1, 'COMPLETED')]) // changed on another till since
    expect(shown()).toEqual(['1 COMPLETED'])
})

test('a change the server refuses is put back', async () => {
    await load([order(1)])
    ApiManager.updateOrderStatus.mockRejectedValueOnce(new Error('No'))
    showStatus(1, 'DELIVERING')
    await expect(saveStatus(1, 'DELIVERING')).rejects.toThrow('No')
    expect(shown()).toEqual(['1 PENDING'])
})

test('changes to an order reach the server in the order they were made', async () => {
    await load([order(1)])
    const first = later()
    ApiManager.updateOrderStatus.mockReturnValueOnce(first.promise).mockResolvedValueOnce({})
    showStatus(1, 'DELIVERING')
    const one = saveStatus(1, 'DELIVERING')
    showStatus(1, 'COMPLETED')
    const two = saveStatus(1, 'COMPLETED')
    await Promise.resolve()
    expect(ApiManager.updateOrderStatus.mock.calls).toEqual([[1, 'DELIVERING']])
    first.answer({})
    await Promise.all([one, two])
    expect(ApiManager.updateOrderStatus.mock.calls).toEqual([[1, 'DELIVERING'], [1, 'COMPLETED']])
    expect(shown()).toEqual(['1 COMPLETED'])
})

test('a cancelled order goes at once, and comes back if the server refuses', async () => {
    await load([order(2), order(1)])
    ApiManager.deleteOrder.mockResolvedValueOnce({})
    const removing = removeOrder(2)
    expect(shown()).toEqual(['1 PENDING'])
    await removing
    ApiManager.deleteOrder.mockRejectedValueOnce(new Error('No'))
    await expect(removeOrder(1)).rejects.toThrow('No')
    expect(shown()).toEqual(['1 PENDING'])
})

test('nothing is left after signing out, even by an answer still on its way', async () => {
    await load([order(1)])
    const { promise, answer } = later()
    ApiManager.getTodayOrders.mockReturnValueOnce(promise)
    const refresh = refreshOrders()
    clearOrders()
    answer([order(1)])
    await refresh
    expect(shown()).toEqual([])
})

test('orders stay when they cannot be loaded again', async () => {
    await load([order(1)])
    ApiManager.getTodayOrders.mockRejectedValueOnce(new Error('Can\'t reach the server.'))
    await expect(refreshOrders()).rejects.toThrow('Can\'t reach the server.')
    expect(shown()).toEqual(['1 PENDING'])
})
