const ENDPOINTS = {
    ORDER: (id) => `/orders/${id}`,
    ORDERS_TODAY: () => '/orders/today',
    ORDERS_BETWEEN: (from, to) => `/orders/between?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    OPEN_ORDERS: (before) => `/orders/open?before=${encodeURIComponent(before)}`,
    BULK_CLOSE_ORDERS: () => '/orders/bulk-close',

    BROADCAST: () => '/notifications/broadcast',
    AUDIENCE: () => '/notifications/audience',

    APP_DATA: () => '/app-data',
    ACCEPTING_ORDERS: () => '/app-data/accepting-orders',

    EVENTS: () => '/events/staff'
}

export default ENDPOINTS
