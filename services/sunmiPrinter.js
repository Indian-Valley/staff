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
 * @param {object} customer - the customer who's making this order if needed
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
        payment_method: 'CASH',
        items: [
            { name: 'Sample dish', quantity: 2, price: 5 },
            { name: 'Sample dish with a longer name', quantity: 1, price: 2.5 }
        ],
        other: { 'Subtotal': 12.5, 'Discounts': 1.25, 'Service Fee': 0.5, 'Points Earned': 0 },
        total_price: 11.75
    }, null, null, copies)
}

// Sends the whole receipt as one buffered job. Waiting for the printer after every line took 10-20
// seconds, and closing the app part way through left half a receipt.
async function printReceipt(kind, order, address, customer) {
    const started = Date.now()
    const sendLine = line => line.catch(error => console.log(`Receipt line failed for order ${order.id}`, error))

    await SunmiPrinterLibrary.enterPrinterBuffer(true)
    try {
        if (kind === 'kitchen') sendKitchenCopy(sendLine, order)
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
const KITCHEN_ITEM_SIZE = 56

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

// Only what the kitchen needs to cook the order, large enough to read from a distance.
function sendKitchenCopy(send, order) {
    const rule = () => {
        send(SunmiPrinterLibrary.setFontSize(32))
        send(SunmiPrinterLibrary.printText('____________________________________'))
        send(SunmiPrinterLibrary.lineWrap(1))
    }

    send(SunmiPrinterLibrary.setAlignment('center'))
    send(SunmiPrinterLibrary.setTextStyle('bold', true))
    send(SunmiPrinterLibrary.setFontSize(64))
    send(SunmiPrinterLibrary.printText(`#${order.id}`))
    send(SunmiPrinterLibrary.setFontSize(48))
    send(SunmiPrinterLibrary.printText(order.is_delivery? 'DELIVERY' : 'COLLECTION'))
    send(SunmiPrinterLibrary.printText(`${order.is_asap? 'ASAP - ' : 'Due at: '}${formatTargetTime(order.target_time)}`))
    send(SunmiPrinterLibrary.setFontSize(32))
    send(SunmiPrinterLibrary.printText(order.customer_name))
    rule()

    // Characters are half as wide as the font size. Long names wrap in line with the name rather
    // than under the quantity.
    send(SunmiPrinterLibrary.setAlignment('left'))
    const lineLength = Math.floor(PAPER_WIDTH / (KITCHEN_ITEM_SIZE / 2))
    const quantityLength = Math.max(...order.items.map(item => `${item.quantity}x `.length))
    let total = 0

    for (const item of order.items) {
        total += item.quantity
        send(SunmiPrinterLibrary.setFontSize(KITCHEN_ITEM_SIZE))
        wrapText(item.name, lineLength - quantityLength).forEach((line, i) => {
            const quantity = i === 0? `${item.quantity}x ` : ''
            send(SunmiPrinterLibrary.printText(quantity.padEnd(quantityLength) + line))
        })
        // A small gap, so wrapped names don't run into the next dish.
        send(SunmiPrinterLibrary.setFontSize(20))
        send(SunmiPrinterLibrary.printText(' '))
    }
    rule()

    if (order.notes) {
        send(SunmiPrinterLibrary.setFontSize(40))
        send(SunmiPrinterLibrary.printText('NOTES'))
        for (const paragraph of order.notes.split('\n')) {
            wrapText(paragraph, Math.floor(PAPER_WIDTH / 20)).forEach(line => send(SunmiPrinterLibrary.printText(line)))
        }
        rule()
    }

    send(SunmiPrinterLibrary.setAlignment('center'))
    send(SunmiPrinterLibrary.setFontSize(40))
    send(SunmiPrinterLibrary.printText(`${total} item${total === 1? '' : 's'}`))
    send(SunmiPrinterLibrary.setTextStyle('bold', false))
    send(SunmiPrinterLibrary.lineWrap(4))
}

// Times come from the database as HH:MM:SS.
function formatTargetTime(time) {
    return time?.slice(0, 5) ?? ''
}

function sendCustomerCopy(send, order, address, customer) {
    const date = new Date(order.created_at)
    const other = order.other ?? {} // missing on the oldest orders

    sendLogo(send)

    send(SunmiPrinterLibrary.lineWrap(1))
    send(SunmiPrinterLibrary.setAlignment('center'))
    send(SunmiPrinterLibrary.setTextStyle('bold', true))
    send(SunmiPrinterLibrary.setFontSize(46))
    send(SunmiPrinterLibrary.printText('Indian Valley'))
    send(SunmiPrinterLibrary.setFontSize(32))
    send(SunmiPrinterLibrary.printText('Restaurant & Takeaway'))
    send(SunmiPrinterLibrary.printText('___________________________________'))
    send(SunmiPrinterLibrary.lineWrap(1))
    send(SunmiPrinterLibrary.setTextStyle('bold', false))
    send(SunmiPrinterLibrary.setFontSize(28))
    send(SunmiPrinterLibrary.printText('59 Cotmandene Crescent'))
    send(SunmiPrinterLibrary.printText('St Pauls Cray, Orpington'))
    send(SunmiPrinterLibrary.printText('BR5 2RA'))
    send(SunmiPrinterLibrary.printText('Tel. 0208 300 8088'))
    send(SunmiPrinterLibrary.setFontSize(32))
    send(SunmiPrinterLibrary.printText('___________________________________'))
    send(SunmiPrinterLibrary.lineWrap(1))

    send(SunmiPrinterLibrary.setAlignment('left'))
    send(SunmiPrinterLibrary.setFontSize(26))
    send(SunmiPrinterLibrary.printText(`Order #${order.id}`))
    send(SunmiPrinterLibrary.printText(`Placed at ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')} on ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`))
    send(SunmiPrinterLibrary.lineWrap(1))

    send(SunmiPrinterLibrary.setAlignment('center'))
    send(SunmiPrinterLibrary.setFontSize(48))
    send(SunmiPrinterLibrary.setTextStyle('bold', true))
    send(SunmiPrinterLibrary.printText(`${order.is_asap? 'ASAP - ' : 'Due at: '}${formatTargetTime(order.target_time)}`))
    send(SunmiPrinterLibrary.lineWrap(2))

    send(SunmiPrinterLibrary.setAlignment('left'))
    send(SunmiPrinterLibrary.setFontSize(36))

    if (order.is_delivery) {
        send(SunmiPrinterLibrary.printText('DELIVERY'))
        send(SunmiPrinterLibrary.setTextStyle('bold', false))
        send(SunmiPrinterLibrary.printText(order.customer_name))

        send(SunmiPrinterLibrary.printText(address.line1))
        if (address.line2) send(SunmiPrinterLibrary.printText(address.line2))
        send(SunmiPrinterLibrary.printText(address.town))
        send(SunmiPrinterLibrary.printText(address.postcode))

    } else {
        send(SunmiPrinterLibrary.printText(`COLLECTION`))
        send(SunmiPrinterLibrary.setTextStyle('bold', false))

        send(SunmiPrinterLibrary.printText(order.customer_name))
        if (customer?.tel) send(SunmiPrinterLibrary.printText(customer.tel))
    }
    send(SunmiPrinterLibrary.setFontSize(32))
    send(SunmiPrinterLibrary.printText('____________________________________'))
    send(SunmiPrinterLibrary.lineWrap(1))

    if (order.notes) {
        send(SunmiPrinterLibrary.setTextStyle('bold', true))
        send(SunmiPrinterLibrary.printText('NOTES'))
        send(SunmiPrinterLibrary.setTextStyle('bold', false))

        send(SunmiPrinterLibrary.lineWrap(1))
        send(SunmiPrinterLibrary.setAlignment('left'))
        send(SunmiPrinterLibrary.printText(order.notes))
        send(SunmiPrinterLibrary.printText('____________________________________'))
        send(SunmiPrinterLibrary.lineWrap(1))
    }

    if (address?.delivery_notes) {
        send(SunmiPrinterLibrary.setTextStyle('bold', true))
        send(SunmiPrinterLibrary.printText('DELIVERY INSTRUCTIONS'))
        send(SunmiPrinterLibrary.setTextStyle('bold', false))

        send(SunmiPrinterLibrary.lineWrap(1))
        send(SunmiPrinterLibrary.setAlignment('left'))
        send(SunmiPrinterLibrary.printText(address.delivery_notes))
        send(SunmiPrinterLibrary.printText('____________________________________'))
        send(SunmiPrinterLibrary.lineWrap(1))
    }


    send(SunmiPrinterLibrary.printColumnsText(['Q.', 'Items', 'Price'], [4, 22, 8], ['left', 'left', 'left']))

    const printOrderItemLine = (quantity, item, price) =>
        send(SunmiPrinterLibrary.printColumnsText(
            [`${quantity}x`, item, `£${price.toFixed(2)}`],
            [4, 22, 8],
            ['right', 'left', 'right']
        ))

    for (const item of order.items) {
        printOrderItemLine(item.quantity, item.name, item.price * item.quantity)
    }

    send(SunmiPrinterLibrary.lineWrap(1))
    if (other.Subtotal) send(SunmiPrinterLibrary.printColumnsText(['Subtotal', `£${other.Subtotal.toFixed(2)}`], [14, 20], ['left', 'right']))

    send(SunmiPrinterLibrary.printText('____________________________________'))
    send(SunmiPrinterLibrary.lineWrap(1))

    if (other['Discounts']) send(SunmiPrinterLibrary.printColumnsText(['Discount', `-£${other['Discounts'].toFixed(2)}`], [14, 20], ['left', 'right']))
    if (other['Points Redeemed']) {
        const points = other['Points Redeemed']
        send(SunmiPrinterLibrary.printColumnsText([`${points} Points Redeemed`, `-£${(points/100).toFixed(2)}`], [14, 20], ['left', 'right']))
        send(SunmiPrinterLibrary.setAlignment('left'))
        send(SunmiPrinterLibrary.setFontSize(20))
        send(SunmiPrinterLibrary.printText('£5 per 500 Points Redeemed'))
        send(SunmiPrinterLibrary.setFontSize(32))
    }
    if (other['Delivery Fee']) send(SunmiPrinterLibrary.printColumnsText(['Delivery Fee', `£${other['Delivery Fee'].toFixed(2)}`], [14, 20], ['left', 'right']))
    if (other['Service Fee']) send(SunmiPrinterLibrary.printColumnsText(['Service Fee', `£${other['Service Fee'].toFixed(2)}`], [14, 20], ['left', 'right']))

    send(SunmiPrinterLibrary.printColumnsText(['Total', `£${order.total_price.toFixed(2)}`], [14, 20], ['left', 'right']))

    send(SunmiPrinterLibrary.printText('____________________________________'))
    send(SunmiPrinterLibrary.lineWrap(1))
    send(SunmiPrinterLibrary.setFontSize(40))
    send(SunmiPrinterLibrary.setAlignment('center'))

    if (order.payment_method==='CASH') {
        send(SunmiPrinterLibrary.printText(`Customer to Pay`))
    } else {
        send(SunmiPrinterLibrary.printText(`Paid by Card`))
    }
    send(SunmiPrinterLibrary.setFontSize(32))
    send(SunmiPrinterLibrary.printText('____________________________________'))
    send(SunmiPrinterLibrary.lineWrap(1))

    if (other['Points Earned']) {
        send(SunmiPrinterLibrary.printText(`You earned ${other['Points Earned']} points`))
        send(SunmiPrinterLibrary.printText(`on this order! `))
        send(SunmiPrinterLibrary.printText('____________________________________'))
        send(SunmiPrinterLibrary.lineWrap(1))
    }
    send(SunmiPrinterLibrary.setAlignment('left'))

    send(SunmiPrinterLibrary.setAlignment('center'))
    send(SunmiPrinterLibrary.printQRCode('https://www.indianvalley.co.uk/', 8, 'middle'))
    send(SunmiPrinterLibrary.lineWrap(2))

    send(SunmiPrinterLibrary.setAlignment('center'))
    send(SunmiPrinterLibrary.setFontSize(24))
    send(SunmiPrinterLibrary.printText('Order online and book tables through'))
    send(SunmiPrinterLibrary.printText('www.indianvalley.co.uk'))
    send(SunmiPrinterLibrary.lineWrap(4))
}
