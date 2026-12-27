import * as SunmiPrinterLibrary from '@mitsuharu/react-native-sunmi-printer-library'
import { receiptPrinted, waitForTearOff } from './tearOff'
import { LOGO_WIDTH, logoImageBase64 } from '../components/Logo'

const PRINT_TIMEOUT = 30_000

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December']

/**
 * Initialise the Sunmi printer and return printer info.
 * @returns {Promise<object>} printer info
 */
export async function preparePrinter() {
    await SunmiPrinterLibrary.prepare()
    const printerInfo = await SunmiPrinterLibrary.getPrinterInfo()

    console.log(`serialNumber is ${printerInfo.serialNumber}`)
    console.log(`printerVersion is ${printerInfo.printerVersion}`)
    console.log(`serviceVersion is ${printerInfo.serviceVersion}`)
    console.log(`printerModal is ${printerInfo.printerModal}`)
    console.log(`paperWidth is ${printerInfo.paperWidth}`)
    console.log(`pixelWidth is ${printerInfo.pixelWidth}`)

    const printedLength = await SunmiPrinterLibrary.getPrintedLength()
    console.log(`printedLength is ${printedLength}`)

    const { value, description } = await SunmiPrinterLibrary.getPrinterState()
    console.log(`getPrinterState is (${value}, ${description}).`)

    return printerInfo
}

/**
 * Current printer state. `ready` is false when it can't print, and `description` says why.
 */
export async function getPrinterStatus() {
    await SunmiPrinterLibrary.prepare()
    const { value, description } = await SunmiPrinterLibrary.getPrinterState()
    return { ready: value === 1, description: description ?? `Unknown printer state (${value})` }
}

function sendLogo(send) {
    // Centre with setAlignment, never 'leftSpacing': that also narrows every line printed after it,
    // even once it is set back to 0.
    send(SunmiPrinterLibrary.setAlignment('center'))
    send(SunmiPrinterLibrary.lineWrap(2))
    // 'binary' prints the logo's black and white pixels exactly as they are, with no dithering.
    send(SunmiPrinterLibrary.printImage(logoImageBase64, LOGO_WIDTH, 'binary'))
    send(SunmiPrinterLibrary.lineWrap(1))
}

// One receipt at a time, so an auto print and staff pressing print can't get in each other's way.
let printQueue = Promise.resolve()

/**
 * Print receipts for the given order, waiting for staff to tear off the previous one. Rejects without printing if the printer isn't ready.
 * @param {object} order - the order object
 * @param {object} address - the order's delivery address if needed
 * @param {object} customer - who placed the order: null if they've deleted their account, undefined if it hasn't loaded
 * @param {object} copies - how many of each to print: { kitchen, customer }
 * @param {object} options
 * @param {number} options.skip - how many of those have already been printed
 * @param {function} options.onCopyPrinted - called (and awaited) after each copy has printed
 */
export function printOrderReceipt(order, address, customer, copies, { skip = 0, onCopyPrinted } = {}) {
    // Kitchen first, so cooking can start.
    const kinds = [
        ...Array(copies.kitchen ?? 0).fill('kitchen'),
        ...Array(copies.customer ?? 0).fill('customer')
    ].slice(skip)

    const job = printQueue.then(async () => {
        if (order.is_delivery && !address && kinds.includes('customer')) {
            throw new Error('The delivery address has not loaded yet')
        }

        for (const kind of kinds) {
            await waitForTearOff(`${kind === 'kitchen'? 'Kitchen' : 'Customer'} copy of order #${order.id} prints next`)
            const { ready, description } = await getPrinterStatus()
            if (!ready) throw new Error(description)
            await printReceipt(kind, order, address, customer)
            receiptPrinted()
            await onCopyPrinted?.()
        }
    })
    printQueue = job.catch(() => {})
    return job
}

/**
 * Print a sample receipt, to check the printer and the layout.
 */
export function printTestReceipt(copies) {
    return printOrderReceipt({
        id: 'TEST',
        created_at: new Date().toISOString(),
        customer_name: 'TEST PRINT - NOT AN ORDER',
        is_asap: true,
        target_time: '00:00:00',
        is_delivery: false,
        payment_method: 'CARD',
        notes: 'Sample notes for the kitchen',
        items: [
            { section: 'STARTERS', name: 'SAMPLE STARTER', quantity: 2, price: 5 },
            { section: 'MAINS', name: 'SAMPLE MAIN WITH A MUCH LONGER NAME', quantity: 1, price: 12.5 }
        ],
        other: {
            'Subtotal': 22.5, 'Service Fee': 0.5, 'Points Earned': 0,
            'Payment': { method: 'Visa', last4: '0000', amount: 23 }
        },
        total_price: 23
    }, null, { tel: '07700 900123' }, copies)
}

// Sends the whole receipt as one buffered job. Waiting for the printer after every line took 10-20
// seconds, and closing the app part way through left half a receipt.
async function printReceipt(kind, order, address, customer) {
    const started = Date.now()
    const sendLine = line => line.catch(error => console.log(`Receipt line failed for order ${order.id}`, error))

    await SunmiPrinterLibrary.enterPrinterBuffer(true)
    try {
        if (kind === 'kitchen') sendKitchenCopy(sendLine, order, address)
        else sendCustomerCopy(sendLine, order, address, customer)
    } catch (error) {
        // Nothing has printed yet. Leave without committing; the next receipt clears the buffer.
        SunmiPrinterLibrary.exitPrinterBuffer(false).catch(() => {})
        throw error
    }

    // Don't wait for the lines before this: the printer only answers them once the job is committed.
    // Resolves when the paper is out, with "<code> <message>" where code 0 is success.
    const result = await withTimeout(SunmiPrinterLibrary.exitPrinterBuffer(true))
    if (typeof result === 'string' && !result.startsWith('0')) throw new Error(`Printing failed (${result})`)
    console.log(`Printed ${kind} copy of order ${order.id} in ${Date.now() - started}ms`)
}

function withTimeout(promise) {
    let timer
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('The printer did not respond')), PRINT_TIMEOUT)
    })
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

const PAPER_WIDTH = 576 // printable dots on 80mm paper

// Characters are half as wide as the font size.
const lineLength = size => Math.floor(PAPER_WIDTH / (size / 2))

const money = amount => `£${amount.toFixed(2)}`

// Break text into lines of at most `width` characters, between words where possible.
export function wrapText(text, width) {
    const lines = []
    let line = ''
    for (let word of String(text).split(/\s+/).filter(Boolean)) {
        if (line && line.length + 1 + word.length > width) {
            lines.push(line)
            line = ''
        }
        while (word.length > width) {
            lines.push(word.slice(0, width))
            word = word.slice(width)
        }
        line = line? `${line} ${word}` : word
    }
    if (line) lines.push(line)
    return lines
}

/** The items under their headings: [{ title: 'STARTERS', items }]. Orders from before sections have no title. */
function inSections(items) {
    const sections = []
    for (const item of items) {
        const title = item.section ?? (items.some(({ section }) => section)? 'OTHER' : null)
        if (sections.length === 0 || sections.at(-1).title !== title) sections.push({ title, items: [] })
        sections.at(-1).items.push(item)
    }
    return sections
}

const addressLines = ({ line1, line2, town, postcode }) => [line1, line2, town, postcode].filter(Boolean)

// The last line of both copies, to check what's in the bag against.
const itemCount = order => `Order Items: ${order.items.reduce((sum, item) => sum + item.quantity, 0)}`

/** The commands a receipt is made of. Text is wrapped here, as the printer breaks it in the middle of words. */
function writer(send) {
    let size = 32
    const print = line => send(SunmiPrinterLibrary.printText(line))

    const write = {
        size: value => {
            size = value
            send(SunmiPrinterLibrary.setFontSize(value))
        },
        bold: on => send(SunmiPrinterLibrary.setTextStyle('bold', on)),
        align: side => send(SunmiPrinterLibrary.setAlignment(side)),
        gap: lines => send(SunmiPrinterLibrary.lineWrap(lines)),
        text: text => {
            for (const paragraph of String(text).split('\n')) {
                const lines = wrapText(paragraph, lineLength(size))
                if (lines.length > 0) lines.forEach(print)
                else print(' ')
            }
        },
        // `right` goes at the end of the first line. More lines start under the text after `indent`.
        // One character is left free, in case the printer's £ is wider than its other characters.
        row: (left, right = '', indent = '') => {
            const width = lineLength(size) - 1
            const [first, ...rest] = wrapText(left, width - indent.length - (right? right.length + 1 : 0))
            print(indent + first + right.padStart(width - indent.length - first.length))
            rest.forEach(line => print(' '.repeat(indent.length) + line))
        },
        rule: () => {
            const before = size
            write.size(32)
            print('_'.repeat(lineLength(32)))
            write.gap(1)
            write.size(before)
        }
    }
    return write
}

// Only what's needed to cook the order and hand it over, large enough to read from a distance.
function sendKitchenCopy(send, order, address) {
    const { size, bold, align, gap, text, row, rule } = writer(send)

    align('center')
    bold(true)
    size(56)
    text(`#${order.id}`)
    size(40)
    text(order.is_delivery? 'DELIVERY' : 'COLLECTION')
    text(`${order.is_asap? 'ASAP - ' : 'Due at: '}${formatTargetTime(order.target_time)}`)
    rule()
    align('left')

    if (order.notes) {
        text('NOTES')
        text(order.notes)
        rule()
    }

    const quantityLength = Math.max(...order.items.map(item => `${item.quantity}x `.length))

    inSections(order.items).forEach(({ title, items }, i) => {
        size(32)
        if (title && i > 0) text(' ')
        if (title) text(`${title} `.padEnd(lineLength(32), '-'))
        for (const item of items) {
            size(48)
            row(item.short_name ?? item.name, '', `${item.quantity}x `.padEnd(quantityLength))
            // A small gap, so wrapped names don't run into the next dish.
            size(16)
            text(' ')
        }
    })
    rule()

    size(36)
    text(order.customer_name)
    bold(false)
    if (order.is_delivery) (address? addressLines(address) : ['Address not loaded']).forEach(text)
    rule()

    align('center')
    bold(true)
    text(itemCount(order))
    gap(4)
}

// Times come from the database as HH:MM:SS.
function formatTargetTime(time) {
    return time?.slice(0, 5) ?? ''
}

function sendCustomerCopy(send, order, address, customer) {
    const { size, bold, align, gap, text, row, rule } = writer(send)
    const date = new Date(order.created_at)
    const other = order.other ?? {} // missing on the oldest orders

    sendLogo(send)

    gap(1)
    align('center')
    bold(true)
    size(46)
    text('Indian Valley')
    size(32)
    text('Restaurant & Takeaway')
    rule()
    bold(false)
    size(28)
    text('59 Cotmandene Crescent')
    text('St Pauls Cray, Orpington')
    text('BR5 2RA')
    text('Tel. 0208 300 8088')
    rule()

    align('left')
    size(26)
    text(`Order #${order.id}`)
    text(`Placed at ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')} on ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`)
    gap(1)

    size(36)
    bold(true)
    text(`${order.is_asap? 'ASAP - ' : 'Due at: '}${formatTargetTime(order.target_time)}`)
    gap(1)

    text(order.is_delivery? 'DELIVERY' : 'COLLECTION')
    bold(false)
    text(order.customer_name)
    text(customer === undefined? 'Phone number not loaded' : customer?.tel || 'No phone number')
    if (order.is_delivery) addressLines(address).forEach(text)
    size(32)
    rule()

    const printNotes = (title, notes) => {
        bold(true)
        text(title)
        bold(false)
        gap(1)
        text(notes)
        rule()
    }
    if (order.notes) printNotes('NOTES', order.notes)
    if (address?.delivery_notes) printNotes('DELIVERY INSTRUCTIONS', address.delivery_notes)

    const quantityLength = Math.max(...order.items.map(item => `${item.quantity}x `.length))

    for (const { title, items } of inSections(order.items)) {
        if (title) {
            bold(true)
            text(title)
            bold(false)
        }
        for (const item of items) {
            row(item.short_name ?? item.name, money(item.price * item.quantity), `${item.quantity}x `.padEnd(quantityLength))
        }
        gap(1)
    }

    if (other['Subtotal']) row('Subtotal', money(other['Subtotal']))
    rule()

    if (other['Discounts']) row('Discount', `-${money(other['Discounts'])}`)
    if (other['Points Redeemed']) {
        const points = other['Points Redeemed']
        row(`${points} Points Redeemed`, `-${money(points / 100)}`)
        size(20)
        text('£5 per 500 Points Redeemed')
        size(32)
    }
    if (other['Delivery Fee']) row('Delivery Fee', money(other['Delivery Fee']))
    if (other['Service Fee']) row('Service Fee', money(other['Service Fee']))
    row('Total', money(order.total_price))
    rule()

    align('center')
    size(40)
    text(order.payment_method === 'CASH'? 'Customer to Pay' : 'Paid by Card')
    size(32)

    const payment = other['Payment'] // missing on cash orders, and on card orders from before it was saved
    if (payment) {
        gap(1)
        align('left')
        if (payment.wallet) row('Paid with', payment.wallet)
        if (payment.last4) row('Card', `${payment.method} **** ${payment.last4}`)
        row('Amount', money(payment.amount))
        align('center')
    }
    rule()

    if (other['Points Earned']) {
        text(`You earned ${other['Points Earned']} points`)
        text('on this order!')
        rule()
    }

    send(SunmiPrinterLibrary.printQRCode('https://www.indianvalley.co.uk/', 8, 'middle'))
    gap(2)

    size(24)
    text('Order online and book tables through')
    text('www.indianvalley.co.uk')
    rule()

    size(36)
    bold(true)
    text(itemCount(order))
    gap(4)
}
