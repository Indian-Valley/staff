import { displayName } from '@/lib/format'

/** The four lists an order moves through. `title` is on the Orders page, `name` in a sentence. */
export const STATUSES = [
    { status: 'PENDING', title: 'Preparing', name: 'being prepared', icon: 'chef-hat', tone: 'gold' },
    { status: 'DELIVERING', title: 'Delivering', name: 'out for delivery', icon: 'moped', tone: 'sky' },
    { status: 'READY TO COLLECT', title: 'Pickup', name: 'waiting to be collected', icon: 'shopping', tone: 'sky' },
    { status: 'COMPLETED', title: 'Done', name: 'finished', icon: 'check-circle', tone: 'accent' }
]

export const describeStatus = status => STATUSES.find(known => known.status === status) ?? STATUSES[0]

/**
 * What happens to an order next, or null once it's finished: the `status` it gets, the button to
 * press for it (`title`, or `short` where there's little room), and what to say once it's `done`.
 */
export function nextStep({ status, is_delivery }) {
    switch (status) {
        case 'COMPLETED':
            return null
        case 'DELIVERING':
            return { status: 'COMPLETED', title: 'Delivered', short: 'Delivered', icon: 'check', done: 'delivered' }
        case 'READY TO COLLECT':
            return { status: 'COMPLETED', title: 'Collected', short: 'Collected', icon: 'check', done: 'collected' }
        default:
            return is_delivery?
                { status: 'DELIVERING', title: 'Out for delivery', short: 'Send out', icon: 'moped', done: 'out for delivery' } :
                { status: 'READY TO COLLECT', title: 'Ready to collect', short: 'Ready', icon: 'shopping', done: 'ready to collect' }
    }
}

export const typeOf = order => order.is_delivery?
    { title: 'Delivery', icon: 'moped', tone: 'sky' } :
    { title: 'Collection', icon: 'shopping', tone: 'gold' }

export const isPaid = order => order.payment_method === 'CARD'

export const itemCount = order => order.items.reduce((total, item) => total + item.quantity, 0)

/** Times come from the database as HH:MM:SS. */
export const dueTime = order => order.target_time?.slice(0, 5) ?? ''

export const addressLines = ({ line1, line2, town, postcode }) => [line1, line2, town, postcode].filter(Boolean)

/** What an order cost, line by line: [label, amount, whether it's taken off]. `other` is how the server stores the parts. */
export function orderCosts({ other, total_price: total }) {
    const costs = [
        ['Subtotal', other?.['Subtotal']],
        ['Delivery', other?.['Delivery Fee']],
        ['Service fee', other?.['Service Fee']],
        ['Discount', other?.['Discounts'], true],
        ['Rewards points', (other?.['Points Redeemed'] ?? 0) / 100, true] // £5 per 500
    ]
    return { costs: costs.filter(([, amount]) => amount), total }
}

/** The dishes under their headings: [{ title: 'Starters', items }]. Older orders have no headings. */
export function inSections(items) {
    const sections = []
    for (const item of items) {
        const title = item.section? displayName(item.section) : null
        if (sections.at(-1)?.title !== title || sections.length === 0) sections.push({ title, items: [] })
        sections.at(-1).items.push(item)
    }
    return sections
}
