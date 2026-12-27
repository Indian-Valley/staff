import { DarkTheme, DefaultTheme } from 'expo-router/react-navigation'

// The same colours and type as the customer app (its src/theme/index.js), with a few differences:
// cards have a thin edge instead of a soft shadow, which is slow to draw on the till, and there's
// a blue for telling deliveries from collections.

// Built into the app by the expo-font plugin (see app.json).
export const fonts = {
    display: 'ShantellSans-ExtraBold' // big, playful headings
}

export const BRAND_GRADIENT = 'linear-gradient(135deg, #2B4D17, #1D7A4B 55%, #177E89)'

const light = {
    text: '#2C332A',
    muted: '#636D60',
    background: '#EBEEE6',
    card: '#FAFBF7',
    field: '#EDF0E8',
    hairline: 'rgba(43, 77, 23, 0.13)',
    switchOff: '#C3C9BE',

    accent: '#0F7A4A', // green text and icons on a card or the background
    accentSoft: 'rgba(15, 129, 78, 0.12)',
    gold: '#8F5F0C',
    goldSoft: 'rgba(229, 169, 59, 0.2)',
    sky: '#1D659C',
    skySoft: 'rgba(29, 120, 190, 0.13)',
    dangerText: '#B23B3B',
    dangerSoft: 'rgba(205, 92, 92, 0.15)',

    toast: '#2C332A',
    toastText: '#F7F7F2',
    toastAccent: '#6FDCA8'
}

const dark = {
    text: '#F7F7F2',
    muted: '#A6AFA3',
    background: '#191E19',
    card: '#252E25',
    field: '#1B211B',
    hairline: 'rgba(255, 255, 255, 0.09)',
    switchOff: '#4B564A',

    accent: '#58CB95',
    accentSoft: 'rgba(56, 178, 121, 0.17)',
    gold: '#EDBB57',
    goldSoft: 'rgba(229, 169, 59, 0.17)',
    sky: '#8CC4EE',
    skySoft: 'rgba(80, 160, 220, 0.2)',
    dangerText: '#F09A9A',
    dangerSoft: 'rgba(205, 92, 92, 0.2)',

    toast: '#F2F4EE',
    toastText: '#2C332A',
    toastAccent: '#0F7A4A'
}

// The same in both themes: solid fills that carry white text.
const shared = {
    link: '#0F814E',
    linkText: '#FFFFFF',
    danger: '#B23B3B'
}

const buildTheme = (base, palette, isDark) => ({
    ...base,
    dark: isDark,
    colors: { ...base.colors, ...shared, ...palette, border: palette.hairline, primary: shared.link },
    cardStyle: { backgroundColor: palette.card, borderColor: palette.hairline, borderWidth: 1, borderRadius: 20 }
})

export const lightTheme = buildTheme(DefaultTheme, light, false)
export const darkTheme = buildTheme(DarkTheme, dark, true)
