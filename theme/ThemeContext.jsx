import { useSettings } from '@/lib/settings'
import { darkTheme, lightTheme } from '@/theme'
import { createContext, useContext, useEffect } from 'react'
import { Appearance, useColorScheme } from 'react-native'

const ThemeContext = createContext(lightTheme)

export function ThemeProvider({ children }) {

    const chosen = useSettings(settings => settings.theme)
    const deviceScheme = useColorScheme()

    // Passed on to the device, so its keyboard, calendar and buttons match a theme chosen here.
    useEffect(() => { Appearance.setColorScheme(chosen) }, [chosen])

    const isDark = (chosen === 'auto'? deviceScheme : chosen) === 'dark'

    return <ThemeContext.Provider value={isDark? darkTheme : lightTheme}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)
