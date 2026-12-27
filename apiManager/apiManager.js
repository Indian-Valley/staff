import APIMethods from '@/apiManager/apiMethods'
import ENDPOINTS from '@/apiManager/EndPoints'

const data = answer => answer.data

/**
 * Everything the app asks of the server. Each gives what was asked for, or throws an error whose
 * message can be shown to staff. Orders come with their `customer` and `address`.
 */
const ApiManager = {
    getTodayOrders: () => APIMethods.get(ENDPOINTS.ORDERS_TODAY()).then(data),

    /** Orders placed from `from`, up to but not including `to`. */
    getOrdersBetween: (from, to) => APIMethods.get(ENDPOINTS.ORDERS_BETWEEN(from.toISOString(), to.toISOString())).then(data),

    /** Unfinished orders placed before the given time. */
    getOpenOrders: (before) => APIMethods.get(ENDPOINTS.OPEN_ORDERS(before.toISOString())).then(data),

    updateOrderStatus: (id, status) => APIMethods.patch(ENDPOINTS.ORDER(id), { status }),
    deleteOrder: (id) => APIMethods.delete(ENDPOINTS.ORDER(id)),
    bulkCloseOrders: (ids) => APIMethods.post(ENDPOINTS.BULK_CLOSE_ORDERS(), { ids }),

    /** Gives how many customers it reached: { customers, pushed, emailed, texted }. */
    broadcast: (post) => APIMethods.post(ENDPOINTS.BROADCAST(), post).then(data),

    /** How many customers want posts by email and by text as well. */
    getAudience: () => APIMethods.get(ENDPOINTS.AUDIENCE()).then(data),

    getAcceptingOrders: async () => {
        const saved = data(await APIMethods.get(ENDPOINTS.APP_DATA())).find(item => item.data === 'Accepting Orders')
        return saved? Number(saved.value) !== 0 : true
    },
    setAcceptingOrders: (accepting) => APIMethods.patch(ENDPOINTS.ACCEPTING_ORDERS(), { accepting }),

    events: (token) => APIMethods.events(token)
}

export default ApiManager
