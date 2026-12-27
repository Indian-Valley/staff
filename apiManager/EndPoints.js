const ENDPOINTS = {
    ORDERS: () => '/orders',
    SPECIFIC_ORDER: (id) => `/orders/${id}`,
    ORDERS_FROM: (date) => `/orders/from/${date}`,
    ORDERS_TODAY: () => '/orders/today',

    ORDERS_BETWEEN: (from, to) => `/orders/between?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    OPEN_ORDERS: (before) => `/orders/open?before=${encodeURIComponent(before)}`,
    BULK_CLOSE_ORDERS: () => '/orders/bulk-close',

    BROADCAST: () => '/notifications/broadcast',
    AUDIENCE: () => '/notifications/audience',

    ORDER_CUSTOMER_DETAILS: (id) => `/orders/${id}/customer`,

    ADDRESS: (id) => `/addresses/${id}`,

    APP_DATA: () => '/app-data',
    ACCEPTING_ORDERS: () => '/app-data/accepting-orders',

    EVENTS: () => '/events/staff',
}

export default ENDPOINTS;