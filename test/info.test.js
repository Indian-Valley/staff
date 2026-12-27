import { count, displayName, formatDate, formatTime, money } from '@/lib/format'
import { addressLines, dueTime, inSections, itemCount, nextStep, orderCosts } from '@/lib/orderInfo'
import { addDays, splitWeek, startOfWeek, summarise } from '@/lib/orderStats'

test('money, counts, dates and names', () => {
    expect(money(12.5)).toBe('£12.50')
    expect(money(undefined)).toBe('£0.00')
    expect(['999.99', 1000, 1234567.5].map(money)).toEqual(['£999.99', '£1,000.00', '£1,234,567.50'])
    expect([count(1, 'order'), count(0, 'order')]).toEqual(['1 order', '0 orders'])
    const date = new Date(2026, 11, 7, 9, 5)
    expect([formatTime(date), formatDate(date)]).toEqual(['09:05', 'Mon 7 Dec 2026'])
    expect(displayName('KING PRAWN KORMA (MAIN)')).toBe('King Prawn Korma (Main)')
    expect(displayName('SET MEAL FOR TWO WITH RICE')).toBe('Set Meal for Two with Rice')
    expect(displayName('COKE (330ml)')).toBe('Coke (330ml)')
})

test('what happens to an order next', () => {
    const next = (status, is_delivery) => nextStep({ status, is_delivery })?.status
    expect(next('PENDING', true)).toBe('DELIVERING')
    expect(next('PENDING', false)).toBe('READY TO COLLECT')
    expect(next('DELIVERING', true)).toBe('COMPLETED')
    expect(next('READY TO COLLECT', false)).toBe('COMPLETED')
    expect(next('COMPLETED', true)).toBeUndefined()
})

test('details of an order', () => {
    expect(dueTime({ target_time: '19:30:00' })).toBe('19:30')
    expect(dueTime({ target_time: null })).toBe('')
    expect(addressLines({ line1: '1 High Street', line2: '', town: 'Orpington', postcode: 'BR5 2RA' })).toEqual(['1 High Street', 'Orpington', 'BR5 2RA'])
    const items = [{ section: 'STARTERS', quantity: 1 }, { section: 'MAINS', quantity: 2 }, { section: 'MAINS', quantity: 1 }]
    expect(itemCount({ items })).toBe(4)
    expect(inSections(items).map(({ title, items }) => [title, items.length])).toEqual([['Starters', 1], ['Mains', 2]])
    expect(inSections([{ quantity: 1 }, { quantity: 1 }])).toEqual([{ title: null, items: [{ quantity: 1 }, { quantity: 1 }] }])
})

test('what an order cost, with anything that was free left out', () => {
    const { costs, total } = orderCosts({ total_price: 20.5, other: { 'Subtotal': 25, 'Service Fee': 0.5, 'Delivery Fee': 0, 'Points Redeemed': 500 } })
    expect(costs).toEqual([['Subtotal', 25], ['Service fee', 0.5], ['Rewards points', 5, true]])
    expect(total).toBe(20.5)
    expect(orderCosts({ total_price: 9, other: null })).toEqual({ costs: [], total: 9 })
})

test('totals for a day and a week', () => {
    const monday = startOfWeek(new Date(2026, 11, 27)) // a Sunday
    expect(monday).toEqual(new Date(2026, 11, 21))
    const order = (day, total_price, payment_method, is_delivery) => ({
        created_at: addDays(monday, day).toISOString(), total_price, payment_method, is_delivery, items: [{ name: 'NAAN', quantity: 2 }]
    })
    const orders = [order(0, 10, 'CASH', true), order(0, 20, 'CARD', false), order(6, 5, 'CASH', false)]
    expect(summarise(orders)).toMatchObject({
        count: 3, total: 35, cash: { count: 2, total: 15 }, card: { count: 1, total: 20 }, delivery: { count: 1 }, topItems: [{ name: 'NAAN', quantity: 6 }]
    })
    expect(splitWeek(orders, monday).map(({ orders }) => orders.length)).toEqual([2, 0, 0, 0, 0, 0, 1])
})
