// Days and weeks run from local midnight on this device, so an order belongs to the day it was
// placed at the restaurant. setDate (not adding 24 hours) keeps that true when the clocks change.

export function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function addDays(date, days) {
    const result = startOfDay(date)
    result.setDate(result.getDate() + days)
    return result
}

/** The Monday of the given date's week. */
export function startOfWeek(date) {
    return addDays(date, -((date.getDay() + 6) % 7))
}

const sum = (orders, value) => orders.reduce((total, order) => total + (value(order) || 0), 0)
const group = (orders) => ({ count: orders.length, total: sum(orders, order => order.total_price) })

/** Totals for a list of orders. Cancelled orders are deleted, so they are never included. */
export function summarise(orders) {
    const { count, total } = group(orders)

    const quantities = {}
    for (const order of orders) {
        for (const item of order.items ?? []) {
            quantities[item.name] = (quantities[item.name] ?? 0) + (item.quantity ?? 1)
        }
    }

    return {
        count,
        total,
        average: count > 0? total / count : 0,
        cash: group(orders.filter(order => order.payment_method === 'CASH')),
        card: group(orders.filter(order => order.payment_method === 'CARD')),
        delivery: group(orders.filter(order => order.is_delivery)),
        collection: group(orders.filter(order => !order.is_delivery)),
        discounts: sum(orders, order => order.other?.['Discounts']),
        pointsRedeemed: sum(orders, order => order.other?.['Points Redeemed']) / 100, // £5 per 500
        open: orders.filter(order => order.status !== 'COMPLETED').length,
        topItems: Object.entries(quantities)
                        .map(([name, quantity]) => ({ name, quantity }))
                        .sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name))
    }
}

/** Seven { date, orders } entries, Monday to Sunday. */
export function splitWeek(orders, monday) {
    return Array.from({ length: 7 }, (_, i) => {
        const start = addDays(monday, i)
        const end = addDays(monday, i + 1)
        return {
            date: start,
            orders: orders.filter(order => {
                const placed = new Date(order.created_at)
                return placed >= start && placed < end
            })
        }
    })
}
