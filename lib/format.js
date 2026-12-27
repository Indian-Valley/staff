// Written out rather than left to Intl, which is slow on the till, and so that dates look the same
// whatever language the device is set to.
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const twoDigits = number => String(number).padStart(2, '0')

/** "£1,234.50" */
export const money = amount => `£${Number(amount ?? 0).toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ',')}`

/** "1 order", "3 orders" */
export const count = (number, thing) => `${number} ${thing}${number === 1? '' : 's'}`

/** "21:32" */
export const formatTime = date => `${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`

/** "Tue 22" */
export const formatWeekday = date => `${DAYS[date.getDay()]} ${date.getDate()}`

/** "22 Dec" */
export const formatShortDate = date => `${date.getDate()} ${MONTHS[date.getMonth()]}`

/** "Tue 22 Dec 2026" */
export const formatDate = date => `${DAYS[date.getDay()]} ${formatShortDate(date)} ${date.getFullYear()}`

const SMALL_WORDS = ['and', 'for', 'in', 'of', 'or', 'the', 'with']

/** "KING PRAWN KORMA (MAIN)" becomes "King Prawn Korma (Main)", as in the customer app. */
export function displayName(name) {
    return name.trim().split(/\s+/).map((word, i) => {
        if (/\d/.test(word)) return word // sizes: (330ml), (1.25L)
        const lower = word.toLowerCase()
        return i > 0 && SMALL_WORDS.includes(lower)? lower : lower.replace(/[a-z]/, letter => letter.toUpperCase())
    }).join(' ')
}
