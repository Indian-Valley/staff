const ENDPOINTS = {
    ORDERS: () => '/orders',
    SPECIFIC_ORDER: (id) => `/orders/${id}`,
    ORDERS_FROM: (date) => `/orders/from/${date}`,
    ORDERS_TODAY: () => '/orders/today',

    ORDER_CUSTOMER_DETAILS: (id) => `/orders/${id}/customer`,

    ADDRESS: (id) => `/addresses/${id}`,

    EVENTS: () => '/events/staff',
}

export default ENDPOINTS;