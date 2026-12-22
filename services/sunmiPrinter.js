import * as SunmiPrinterLibrary from '@mitsuharu/react-native-sunmi-printer-library'
import { logoImageBase64 } from '../components/Logo'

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
 * Print the restaurant logo.
 */
async function printLogo() {
    await SunmiPrinterLibrary.resetPrinterStyle()
    await SunmiPrinterLibrary.lineWrap(2)
    await SunmiPrinterLibrary.setParagraphStyle('leftSpacing', 160)
    await SunmiPrinterLibrary.printImage(logoImageBase64, 256, 'grayscale')
    await SunmiPrinterLibrary.lineWrap(1)
}

/**
 * Print a full receipt for the given order.
 * @param {object} order - the order object
 * @param {object} address - the order's delivery address if needed
 * @param {object} customer - the customer who's making this order if needed
 */
export async function printOrderReceipt(order, address, customer) {
    const date = new Date(order.created_at)

    await printLogo()

    await SunmiPrinterLibrary.lineWrap(1)
    await SunmiPrinterLibrary.resetPrinterStyle()
    await SunmiPrinterLibrary.setAlignment('center')
    await SunmiPrinterLibrary.setTextStyle('bold', true)
    await SunmiPrinterLibrary.setFontSize(46)
    await SunmiPrinterLibrary.printText('Indian Valley')
    await SunmiPrinterLibrary.setFontSize(32)
    await SunmiPrinterLibrary.printText('Restaurant & Takeaway')
    await SunmiPrinterLibrary.printText('___________________________________')
    await SunmiPrinterLibrary.lineWrap(1)
    await SunmiPrinterLibrary.setTextStyle('bold', false)
    await SunmiPrinterLibrary.setFontSize(28)
    await SunmiPrinterLibrary.printText('59 Cotmandene Crescent')
    await SunmiPrinterLibrary.printText('St Pauls Cray, Orpington')
    await SunmiPrinterLibrary.printText('BR5 2RA')
    await SunmiPrinterLibrary.printText('Tel. 0208 300 8088')
    await SunmiPrinterLibrary.setFontSize(32)
    await SunmiPrinterLibrary.printText('___________________________________')
    await SunmiPrinterLibrary.lineWrap(1)

    await SunmiPrinterLibrary.setAlignment('left')
    await SunmiPrinterLibrary.setFontSize(26)
    await SunmiPrinterLibrary.printText(`Order #${order.id}`)
    await SunmiPrinterLibrary.printText(`Placed at ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')} on ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`)
    await SunmiPrinterLibrary.lineWrap(1)

    await SunmiPrinterLibrary.setAlignment('center')
    await SunmiPrinterLibrary.setFontSize(48)
    await SunmiPrinterLibrary.setTextStyle('bold', true)
    await SunmiPrinterLibrary.printText(`${order.is_asap? 'ASAP - ' : 'Due at: '}${order.target_time}`)
    await SunmiPrinterLibrary.lineWrap(2)

    await SunmiPrinterLibrary.setAlignment('left')
    await SunmiPrinterLibrary.setFontSize(36)

    if (order.is_delivery) {
        await SunmiPrinterLibrary.printText('DELIVERY')
        await SunmiPrinterLibrary.setTextStyle('bold', false)
        await SunmiPrinterLibrary.printText(order.customer_name)

        await SunmiPrinterLibrary.printText(address.line1)
        if (address.line2) await SunmiPrinterLibrary.printText(address.line2)
        await SunmiPrinterLibrary.printText(address.town)
        await SunmiPrinterLibrary.printText(address.postcode)

    } else {
        await SunmiPrinterLibrary.printText(`COLLECTION`)
        await SunmiPrinterLibrary.setTextStyle('bold', false)

        await SunmiPrinterLibrary.printText(order.customer_name)
        if (customer?.tel) await SunmiPrinterLibrary.printText(customer.tel)
    }
    await SunmiPrinterLibrary.setFontSize(32)
    await SunmiPrinterLibrary.printText('____________________________________')
    await SunmiPrinterLibrary.lineWrap(1)

    if (order.notes) {
        await SunmiPrinterLibrary.setTextStyle('bold', true)
        await SunmiPrinterLibrary.printText('NOTES')
        await SunmiPrinterLibrary.setTextStyle('bold', false)

        await SunmiPrinterLibrary.lineWrap(1)
        await SunmiPrinterLibrary.setAlignment('left')
        await SunmiPrinterLibrary.printText(order.notes)
        await SunmiPrinterLibrary.printText('____________________________________')
        await SunmiPrinterLibrary.lineWrap(1)
    }

    if (address?.delivery_notes) {
        await SunmiPrinterLibrary.setTextStyle('bold', true)
        await SunmiPrinterLibrary.printText('DELIVERY INSTRUCTIONS')
        await SunmiPrinterLibrary.setTextStyle('bold', false)

        await SunmiPrinterLibrary.lineWrap(1)
        await SunmiPrinterLibrary.setAlignment('left')
        await SunmiPrinterLibrary.printText(address.delivery_notes)
        await SunmiPrinterLibrary.printText('____________________________________')
        await SunmiPrinterLibrary.lineWrap(1)
    }


    await SunmiPrinterLibrary.printColumnsText(['Q.', 'Items', 'Price'], [4, 22, 8], ['left', 'left', 'left'])

    const printOrderItemLine = async (quantity, item, price) =>
        await SunmiPrinterLibrary.printColumnsText(
            [`${quantity}x`, item, `£${price.toFixed(2)}`],
            [4, 22, 8],
            ['right', 'left', 'right']
        )

    for (const item of order.items) {
        await printOrderItemLine(item.quantity, item.name, item.price * item.quantity)
    }

    await SunmiPrinterLibrary.lineWrap(1)
    await SunmiPrinterLibrary.printColumnsText(['Subtotal', `£${order.other.Subtotal.toFixed(2)}`], [14, 20], ['left', 'right'])

    await SunmiPrinterLibrary.printText('____________________________________')
    await SunmiPrinterLibrary.lineWrap(1)

    if (order.other['Points Redeemed']) {
        const points = order.other['Points Redeemed']
        await SunmiPrinterLibrary.printColumnsText([`${points} Points Redeemed`, `£${(points/100).toFixed(2)}`], [14, 20], ['left', 'right'])
        await SunmiPrinterLibrary.setAlignment('left')
        await SunmiPrinterLibrary.setFontSize(20)
        await SunmiPrinterLibrary.printText('£5 per 500 Points Redeemed')
        await SunmiPrinterLibrary.setFontSize(32)
    }
    if (order.other['Delivery Fee']) await SunmiPrinterLibrary.printColumnsText(['Delivery Fee', `£${order.other['Delivery Fee'].toFixed(2)}`], [14, 20], ['left', 'right'])
    if (order.other['Service Fee']) await SunmiPrinterLibrary.printColumnsText(['Service Fee', `£${order.other['Service Fee'].toFixed(2)}`], [14, 20], ['left', 'right'])

    await SunmiPrinterLibrary.printColumnsText(['Total', `£${order.total_price.toFixed(2)}`], [14, 20], ['left', 'right'])

    await SunmiPrinterLibrary.printText('____________________________________')
    await SunmiPrinterLibrary.lineWrap(1)
    await SunmiPrinterLibrary.setFontSize(40)
    await SunmiPrinterLibrary.setAlignment('center')

    if (order.payment_method==='CASH') {
        await SunmiPrinterLibrary.printText(`Customer to Pay`)
    } else {
        await SunmiPrinterLibrary.printText(`Paid by Card`)
    }
    await SunmiPrinterLibrary.setFontSize(32)
    await SunmiPrinterLibrary.printText('____________________________________')
    await SunmiPrinterLibrary.lineWrap(1)

    await SunmiPrinterLibrary.printText(`You earned ${order.other['Points Earned']} points`)
    await SunmiPrinterLibrary.printText(`on this order! `)
    await SunmiPrinterLibrary.printText('____________________________________')
    await SunmiPrinterLibrary.lineWrap(1)
    await SunmiPrinterLibrary.setAlignment('left')

    await SunmiPrinterLibrary.setParagraphStyle('leftSpacing', 180)
    await SunmiPrinterLibrary.printQRCode('https://www.indianvalley.co.uk/', 8, 'middle')
    await SunmiPrinterLibrary.lineWrap(2)
    await SunmiPrinterLibrary.resetPrinterStyle()

    await SunmiPrinterLibrary.setAlignment('center')
    await SunmiPrinterLibrary.setFontSize(24)
    await SunmiPrinterLibrary.printText('Order online and book tables through')
    await SunmiPrinterLibrary.printText('www.indianvalley.co.uk')
    await SunmiPrinterLibrary.lineWrap(4)
}
